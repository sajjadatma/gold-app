"""Add recoverable product deletion timestamps."""

import sqlalchemy as sa
from alembic import op

revision = "f2a7b3c9d011"
down_revision = "e82a9c1b4d65"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column(
        "product", sa.Column("deleted_at", sa.DateTime(timezone=True), nullable=True)
    )
    op.add_column(
        "product", sa.Column("deleted_previous_status", sa.String(32), nullable=True)
    )


def downgrade():
    op.drop_column("product", "deleted_previous_status")
    op.drop_column("product", "deleted_at")
