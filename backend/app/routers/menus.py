from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from .. import crud, schemas
from ..deps import get_db

router = APIRouter(prefix="/api/menus", tags=["menus"])


@router.get("", response_model=list[schemas.MenuOut])
def list_menus(
    search: str | None = None,
    category: str | None = None,
    status: str | None = None,
    db: Session = Depends(get_db),
):
    menus = crud.get_menus(db, search=search, category=category, status=status)
    return [crud.menu_to_out(m) for m in menus]


@router.post("", response_model=schemas.MenuOut, status_code=201)
def create_menu(payload: schemas.MenuCreate, db: Session = Depends(get_db)):
    menu = crud.create_menu(db, payload)
    return crud.menu_to_out(menu)


@router.get("/{menu_id}", response_model=schemas.MenuOut)
def get_menu(menu_id: int, db: Session = Depends(get_db)):
    menu = crud.get_menu(db, menu_id)
    if menu is None:
        raise HTTPException(status_code=404, detail="Menu not found")
    return crud.menu_to_out(menu)


@router.put("/{menu_id}", response_model=schemas.MenuOut)
def update_menu(menu_id: int, payload: schemas.MenuUpdate, db: Session = Depends(get_db)):
    menu = crud.get_menu(db, menu_id)
    if menu is None:
        raise HTTPException(status_code=404, detail="Menu not found")
    menu = crud.update_menu(db, menu, payload)
    return crud.menu_to_out(menu)


@router.delete("/{menu_id}")
def delete_menu(menu_id: int, db: Session = Depends(get_db)):
    menu = crud.get_menu(db, menu_id)
    if menu is None:
        raise HTTPException(status_code=404, detail="Menu not found")
    mode = crud.delete_menu(db, menu)
    return {"deleted": True, "mode": mode}
