"""Add brand content calendar."""

import sqlalchemy as sa
from alembic import op

revision = "54d72d71d9a1"
down_revision = "f1eb7aefef7a"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "plannerentry",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column(
            "brand_id",
            sa.Uuid(),
            sa.ForeignKey("brand.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("title", sa.String(160), nullable=False),
        sa.Column("day", sa.Date(), nullable=False),
        sa.Column("planned_time", sa.Time(), nullable=True),
        sa.Column("kind", sa.String(8), nullable=False),
        sa.Column(
            "draft_id", sa.Uuid(), sa.ForeignKey("contentdraft.id", ondelete="SET NULL")
        ),
        sa.Column("version", sa.Integer(), nullable=False),
    )
    op.create_index("ix_plannerentry_brand_day", "plannerentry", ["brand_id", "day"])


def downgrade() -> None:
    op.drop_table("plannerentry")
