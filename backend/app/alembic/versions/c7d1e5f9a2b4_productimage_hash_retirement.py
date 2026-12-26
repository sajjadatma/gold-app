"""productimage content hashing and safe retirement

Revision ID: c7d1e5f9a2b4
Revises: b5a9c3e1d7f8
Create Date: 2026-12-26 21:30:00.000000

"""

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'c7d1e5f9a2b4'
down_revision = 'b5a9c3e1d7f8'
branch_labels = None
depends_on = None


def upgrade():
    op.add_column(
        'productimage',
        sa.Column('content_hash', sa.VARCHAR(length=64), nullable=True),
    )
    op.add_column(
        'productimage',
        sa.Column('retired_at', sa.DateTime(timezone=True), nullable=True),
    )
    # At most one active primary image per product.
    op.create_index(
        'uq_productimage_active_primary',
        'productimage',
        ['product_id'],
        unique=True,
        postgresql_where=sa.text(
            'is_primary IS TRUE AND retired_at IS NULL'
        ),
    )
    # At most one active copy of each known file hash per product.
    op.create_index(
        'uq_productimage_active_hash',
        'productimage',
        ['product_id', 'content_hash'],
        unique=True,
        postgresql_where=sa.text(
            "content_hash IS NOT NULL AND retired_at IS NULL"
        ),
    )


def downgrade():
    op.drop_index('uq_productimage_active_hash', table_name='productimage')
    op.drop_index('uq_productimage_active_primary', table_name='productimage')
    op.drop_column('productimage', 'retired_at')
    op.drop_column('productimage', 'content_hash')
