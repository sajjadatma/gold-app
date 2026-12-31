"""Link existing work to daily plans and store personal inbox state."""

import sqlalchemy as sa
from alembic import op

revision = "ead48cb20817"
down_revision = "ac75043f126b"
branch_labels = None
depends_on = None

links = {
    "product_id": "product",
    "source_image_id": "productimage",
    "asset_id": "generatedasset",
    "generation_id": "generationrequest",
}


def upgrade() -> None:
    for field, table in links.items():
        op.add_column(
            "plannerentry",
            sa.Column(
                field, sa.Uuid(), sa.ForeignKey(f"{table}.id", ondelete="SET NULL")
            ),
        )
    op.add_column("plannerentry", sa.Column("selected_cell", sa.Integer()))
    op.add_column("plannerentry", sa.Column("published_at", sa.DateTime(timezone=True)))
    op.add_column("membership", sa.Column("inbox", sa.JSON()))
    op.add_column("contentdraft", sa.Column("review_actor", sa.Uuid()))
    op.alter_column("contentdraft", "product_id", nullable=True)


def downgrade() -> None:
    # Refuse a destructive downgrade if standalone drafts have been created.
    op.alter_column("contentdraft", "product_id", nullable=False)
    op.drop_column("contentdraft", "review_actor")
    op.drop_column("membership", "inbox")
    for field in [*links, "selected_cell", "published_at"]:
        op.drop_column("plannerentry", field)
