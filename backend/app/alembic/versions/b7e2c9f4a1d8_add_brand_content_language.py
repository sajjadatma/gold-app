"""add brand content_language

Revision ID: b7e2c9f4a1d8
Revises: a3f1c2d4e5b6
Create Date: 2026-12-16

"""

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision = "b7e2c9f4a1d8"
down_revision = "a3f1c2d4e5b6"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "brand",
        sa.Column(
            "content_language",
            sa.String(length=16),
            nullable=False,
            server_default="fa",
        ),
    )


def downgrade() -> None:
    op.drop_column("brand", "content_language")
