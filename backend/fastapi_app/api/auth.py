from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.orm import Session
from datetime import timedelta
from typing import Optional
import hashlib

# Local imports
from fastapi_app.models.user import User
from fastapi_app.schemas.user import UserCreate, UserLogin, UserResponse, Token, TokenData
from fastapi_app.database.database import get_db
from fastapi_app.utils.security import create_access_token, verify_password, get_password_hash, get_current_user
from fastapi_app.api import oauth_routes

router = APIRouter()
router.include_router(oauth_routes.router)

@router.post("/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def register(user: UserCreate, db: Session = Depends(get_db)):
    """
    Register a new user
    """
    # Check if username already exists
    db_user = db.query(User).filter(User.username == user.username).first()
    if db_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Username already registered"
        )
    
    # Check if email already exists
    db_user = db.query(User).filter(User.email == user.email).first()
    if db_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered"
        )
    
    # Create new user
    hashed_password = get_password_hash(user.password)
    db_user = User(
        username=user.username,
        email=user.email,
        hashed_password=hashed_password
    )
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    
    return db_user

@router.post("/login", response_model=Token)
def login(user_credentials: UserLogin, db: Session = Depends(get_db)):
    """
    Authenticate user and return access token
    """
    login = user_credentials.login.strip()
    user = db.query(User).filter(
        (User.email == login) | (User.username == login)
    ).first()
    
    # Verify user exists and password is correct
    if not user or not verify_password(user_credentials.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    # Create access token
    access_token_expires = timedelta(minutes=30)
    access_token = create_access_token(
        data={"sub": user.username}, expires_delta=access_token_expires
    )
    
    return {"access_token": access_token, "token_type": "bearer"}

@router.get("/me", response_model=UserResponse)
def get_current_user_data(db: Session = Depends(get_db), token_data: TokenData = Depends(get_current_user)):
    """
    Get current user data
    """
    user = db.query(User).filter(User.username == token_data.username).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


def _next_daily_slot_cost(current_slots: int) -> int:
    """SPEC ladder draft: 50 → 85 → 130 → … for slots beyond free 3."""
    n = max(0, int(current_slots or 3) - 3)
    return 50 + n * 35


@router.get("/shop/daily-slot")
def daily_slot_offer(
    db: Session = Depends(get_db),
    token_data: TokenData = Depends(get_current_user),
):
    user = db.query(User).filter(User.username == token_data.username).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    cost = _next_daily_slot_cost(user.task_slots or 3)
    return {
        "current_slots": user.task_slots or 3,
        "next_slots": (user.task_slots or 3) + 1,
        "cost_achievement_points": cost,
        "have_achievement_points": user.achievement_points or 0,
        "can_afford": (user.achievement_points or 0) >= cost,
    }


@router.post("/shop/daily-slot", response_model=UserResponse)
def buy_daily_slot(
    db: Session = Depends(get_db),
    token_data: TokenData = Depends(get_current_user),
):
    """Spend achievement points for +1 daily active slot."""
    user = db.query(User).filter(User.username == token_data.username).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    cost = _next_daily_slot_cost(user.task_slots or 3)
    if (user.achievement_points or 0) < cost:
        raise HTTPException(
            status_code=400,
            detail=f"Need {cost} achievement points, have {user.achievement_points or 0}.",
        )
    user.achievement_points = (user.achievement_points or 0) - cost
    user.task_slots = (user.task_slots or 3) + 1
    db.commit()
    db.refresh(user)
    return user