"""Keep personal favorites separate from the brand default."""
import sqlalchemy as sa
from alembic import op

revision = "b6c805d4fc17"
down_revision = "f2a7b3c9d011"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column("membership", sa.Column("studio_favorites", sa.JSON(), nullable=True))
    op.add_column("brand", sa.Column("studio_default", sa.String(32), nullable=True))


def downgrade():
    op.drop_column("brand", "studio_default")
    op.drop_column("membership", "studio_favorites")
