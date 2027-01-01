"""Store pricing defaults and a short per-member quotation history."""

import sqlalchemy as sa
from alembic import op

revision = "6a17bcd002af"
down_revision = "ead48cb20817"


def upgrade() -> None:
    op.add_column("brand", sa.Column("pricing_preferences", sa.JSON(), nullable=True))
    op.add_column("membership", sa.Column("pricing_history", sa.JSON(), nullable=True))


def downgrade() -> None:
    op.drop_column("membership", "pricing_history")
    op.drop_column("brand", "pricing_preferences")
