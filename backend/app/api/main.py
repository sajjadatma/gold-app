from typing import Any

from fastapi import APIRouter, Depends, Response

from app.api.deps import get_current_active_superuser
from app.api.routes import items, login, private, users, utils
from app.core.config import settings
from app.modules.brand_import.api import router as brand_assets_router
from app.modules.brand_models.api import router as brand_models_router
from app.modules.brands.api import router as brands_router
from app.modules.content.api import router as content_router
from app.modules.generations.api import router as generations_router
from app.modules.library.api import association_router as library_association_router
from app.modules.library.api import router as library_router
from app.modules.products.api import brand_images_router
from app.modules.products.api import router as products_router
from app.modules.publishing.api import router as publishing_router
from app.modules.zarnegar.api import router as zarnegar_router
from app.providers import kie

api_router = APIRouter()
api_router.include_router(login.router)
api_router.include_router(users.router)
api_router.include_router(utils.router)
api_router.include_router(items.router)
api_router.include_router(brands_router)
api_router.include_router(brand_assets_router)
api_router.include_router(brand_models_router)
api_router.include_router(generations_router)
api_router.include_router(content_router)
api_router.include_router(publishing_router)
api_router.include_router(products_router)
api_router.include_router(brand_images_router)
api_router.include_router(library_router)
api_router.include_router(library_association_router)
api_router.include_router(zarnegar_router)


if settings.FASTAPI_ENV == "development":
    api_router.include_router(private.router)


@api_router.get(
    "/admin/image-balance",
    tags=["Admin"],
    dependencies=[Depends(get_current_active_superuser)],
)
def image_balance(response: Response) -> dict[str, Any]:
    response.headers["Cache-Control"] = "private, no-store"
    return {**kie.balance(), "enabled": settings.IMAGE_PROVIDER == "kie"}
