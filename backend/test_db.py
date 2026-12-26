from sqlalchemy import text
from database import engine

try:
    with engine.connect() as connection:
        result = connection.execute(text("SELECT DATABASE()"))
        print("DATABASE CONNECTION SUCCESSFUL!")
        print("Connected database:", result.scalar())

except Exception as error:
    print("DATABASE CONNECTION FAILED!")
    print("Error:", error)