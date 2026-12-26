
from database import engine, Base
from models.user import User

try:
    Base.metadata.create_all(bind=engine)

    print("USER MODEL CONNECTED SUCCESSFULLY!")
    print("Table:", User.__tablename__)

except Exception as error:
    print("MODEL ERROR:", error)
