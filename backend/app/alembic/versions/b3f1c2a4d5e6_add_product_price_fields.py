"""Add product price fields

Revision ID: b3f1c2a4d5e6
Revises: 54d72d71d9a1
Create Date: 2026-12-15 10:00:00.000000

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'b3f1c2a4d5e6'
down_revision = '54d72d71d9a1'
branch_labels = None
depends_on = None


def upgrade():
    op.add_column('product', sa.Column('price_amount', sa.VARCHAR(length=32), nullable=True))
    op.add_column('product', sa.Column('price_currency', sa.VARCHAR(length=8), nullable=True))


def downgrade():
    op.drop_column('product', 'price_currency')
    op.drop_column('product', 'price_amount')
