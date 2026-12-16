"""add user locale profile columns

Revision ID: a3f1c2d4e5b6
Revises: 54d72d71d9a1
Create Date: 2026-12-16

"""

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision = "a3f1c2d4e5b6"
down_revision = "54d72d71d9a1"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "user",
        sa.Column("language", sa.String(length=16), nullable=False, server_default="fa"),
    )
    op.add_column(
        "user",
        sa.Column(
            "calendar", sa.String(length=16), nullable=False, server_default="jalali"
        ),
    )
    op.add_column(
        "user",
        sa.Column(
            "digits", sa.String(length=16), nullable=False, server_default="persian"
        ),
    )


def downgrade() -> None:
    op.drop_column("user", "digits")
    op.drop_column("user", "calendar")
    op.drop_column("user", "language")
