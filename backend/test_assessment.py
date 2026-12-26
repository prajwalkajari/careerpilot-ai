
from database import engine, Base
from models.user import User
from models.assessment import CareerAssessment

try:
    Base.metadata.create_all(bind=engine)

    print("ASSESSMENT MODEL CONNECTED SUCCESSFULLY!")

    print("Table:", CareerAssessment.__tablename__)

    from sqlalchemy import inspect

    inspector = inspect(engine)

    if inspector.has_table("career_assessments"):
        print("MYSQL TABLE CREATED SUCCESSFULLY!")

except Exception as error:
    print("ASSESSMENT MODEL ERROR:", error)
