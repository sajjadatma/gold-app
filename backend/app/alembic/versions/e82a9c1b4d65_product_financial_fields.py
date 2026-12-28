"""Add optional product financial metadata."""
from alembic import op
import sqlalchemy as sa

revision = "e82a9c1b4d65"
down_revision = "d4f1a2b3c5e7"
branch_labels = None
depends_on = None


def upgrade():
    for name in ("manufacturing_fee_type", "tax_type"):
        op.add_column("product", sa.Column(name, sa.String(16), nullable=True))
    for name in ("manufacturing_fee_amount", "tax_amount"):
        op.add_column("product", sa.Column(name, sa.Numeric(14, 2), nullable=True))


def downgrade():
    for name in ("tax_amount", "manufacturing_fee_amount", "tax_type", "manufacturing_fee_type"):
        op.drop_column("product", name)
