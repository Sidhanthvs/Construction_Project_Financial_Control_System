from psycopg2 import connect, sql
from psycopg2.extensions import ISOLATION_LEVEL_AUTOCOMMIT

try:
    con = connect(dbname='postgres', user='postgres', host='localhost', password='password', port='5433')
    con.set_isolation_level(ISOLATION_LEVEL_AUTOCOMMIT)
    cur = con.cursor()
    cur.execute(sql.SQL("CREATE DATABASE construction_finance;"))
    print("Database created successfully")
    con.close()
except Exception as e:
    print(e)
