#!/usr/bin/env python3
import csv
import sqlite3
import os
from collections import defaultdict

CSV_PATH = os.path.join(os.path.dirname(__file__), 'PIT Roster.csv')
DB_PATH = os.path.join(os.path.dirname(__file__), 'nfl_roster.db')
TABLE_NAME = 'PIT_Roster'


def sanitize(col):
    # basic sanitize for SQL identifiers
    if col is None:
        return 'col'
    s = col.strip()
    if s == '':
        return 'row_id'
    s = s.replace(' ', '_').replace('-', '_')
    s = ''.join(c for c in s if (c.isalnum() or c == '_'))
    if s[0].isdigit():
        s = '_' + s
    return s


def guess_type(values):
    # values: iterable of strings
    is_int = True
    is_float = True
    for v in values:
        if v is None or v == '':
            continue
        try:
            int(v)
        except Exception:
            is_int = False
            try:
                float(v)
            except Exception:
                is_float = False
        if not is_int and not is_float:
            return 'TEXT'
    if is_int:
        return 'INTEGER'
    if is_float:
        return 'REAL'
    return 'TEXT'


def main():
    with open(CSV_PATH, newline='', encoding='utf-8') as f:
        reader = csv.reader(f)
        try:
            header = next(reader)
        except StopIteration:
            raise SystemExit('CSV is empty')

        cols = [sanitize(h) for h in header]

        # collect samples for type inference
        samples = defaultdict(list)
        rows = []
        for i, row in enumerate(reader):
            # pad row if shorter
            if len(row) < len(cols):
                row += [''] * (len(cols) - len(row))
            rows.append(row)
            if i < 200:
                for c, v in zip(cols, row):
                    samples[c].append(v)

    col_types = {c: guess_type(samples[c]) for c in cols}

    # create DB and table
    if os.path.exists(DB_PATH):
        os.remove(DB_PATH)

    conn = sqlite3.connect(DB_PATH)
    cur = conn.cursor()

    col_defs = ', '.join(f'"{c}" {col_types[c]}' for c in cols)
    create_sql = f'CREATE TABLE "{TABLE_NAME}" ({col_defs});'
    cur.execute(create_sql)

    placeholders = ', '.join('?' for _ in cols)
    insert_sql = f'INSERT INTO "{TABLE_NAME}" ({", ".join(["\""+c+"\"" for c in cols])}) VALUES ({placeholders})'

    # convert empty strings to None for NULL
    def conv(row):
        return [None if v == '' else v for v in row]

    batch = [conv(r) for r in rows]
    cur.executemany(insert_sql, batch)
    conn.commit()
    conn.close()

    print(f'Created {DB_PATH} with table {TABLE_NAME} ({len(cols)} columns, {len(rows)} rows)')


if __name__ == '__main__':
    main()
