"""One Gemini assessment per brand and original file."""

import sqlalchemy as sa
from alembic import op

revision = "ac75043f126b"
down_revision = "b6c805d4fc17"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "photoanalysis",
        sa.Column(
            "brand_id",
            sa.Uuid(),
            sa.ForeignKey("brand.id", ondelete="CASCADE"),
            primary_key=True,
        ),
        sa.Column("digest", sa.String(64), primary_key=True),
        sa.Column("model", sa.String(64), nullable=False),
        sa.Column("state", sa.String(16), nullable=False),
        sa.Column("result", sa.JSON(), nullable=True),
        sa.Column("started", sa.DateTime(timezone=True), nullable=False),
    )


def downgrade():
    op.drop_table("photoanalysis")
