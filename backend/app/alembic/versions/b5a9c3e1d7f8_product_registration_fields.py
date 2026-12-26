"""product registration fields, normalized SKU uniqueness and allocation

Revision ID: b5a9c3e1d7f8
Revises: 70e76684e3dd
Create Date: 2026-12-26 21:00:00.000000

"""

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'b5a9c3e1d7f8'
down_revision = '70e76684e3dd'
branch_labels = None
depends_on = None


def upgrade():
    # Jewelry metadata (all optional).
    op.add_column(
        'product',
        sa.Column('weight_grams', sa.Numeric(precision=10, scale=3), nullable=True),
    )
    op.add_column(
        'product', sa.Column('metal_purity', sa.VARCHAR(length=32), nullable=True)
    )
    op.add_column('product', sa.Column('size', sa.VARCHAR(length=64), nullable=True))

    # Normalized SKU mirror for brand-scoped uniqueness.
    op.add_column(
        'product', sa.Column('sku_normalized', sa.VARCHAR(length=128), nullable=True)
    )
    # Fold Persian/Arabic digit variants and unify Persian character variants,
    # mirroring the Python normalize_sku() helper exactly.
    op.execute(
        """
        UPDATE product
        SET sku_normalized = upper(
            translate(
                replace(replace(sku, 'ي', 'ی'), 'ك', 'ک'),
                '۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩',
                '01234567890123456789'
            )
        )
        WHERE sku IS NOT NULL
        """
    )
    # Existing same-brand duplicates would fail loudly here instead of being
    # silently renamed; verified: none exist in current data.
    op.create_index(
        'uq_product_brand_sku_normalized',
        'product',
        ['brand_id', 'sku_normalized'],
        unique=True,
        postgresql_where=sa.text('sku_normalized IS NOT NULL'),
    )

    # Registration idempotency: one product per (brand, creator, request).
    op.add_column(
        'product',
        sa.Column('creation_request_id', sa.Uuid(), nullable=True),
    )
    op.add_column(
        'product',
        sa.Column('creation_request_digest', sa.VARCHAR(length=64), nullable=True),
    )
    op.add_column(
        'product', sa.Column('created_by_id', sa.Uuid(), nullable=True)
    )
    op.create_index(
        'uq_product_creation_request',
        'product',
        ['brand_id', 'created_by_id', 'creation_request_id'],
        unique=True,
        postgresql_where=sa.text('creation_request_id IS NOT NULL'),
    )
    op.create_foreign_key(
        'fk_product_created_by_user_id',
        'product',
        'user',
        ['created_by_id'],
        ['id'],
        ondelete='SET NULL',
    )

    # Deterministic automatic SKU source. Global sequence, brand-scoped
    # uniqueness enforced by the index above; collisions with merchant-chosen
    # SKUs are retried by the allocation service.
    op.execute('CREATE SEQUENCE IF NOT EXISTS product_sku_seq START 1')


def downgrade():
    op.execute('DROP SEQUENCE IF EXISTS product_sku_seq')
    op.drop_constraint('fk_product_created_by_user_id', 'product', type_='foreignkey')
    op.drop_index('uq_product_creation_request', table_name='product')
    op.drop_column('product', 'created_by_id')
    op.drop_column('product', 'creation_request_digest')
    op.drop_column('product', 'creation_request_id')
    op.drop_index('uq_product_brand_sku_normalized', table_name='product')
    op.drop_column('product', 'sku_normalized')
    op.drop_column('product', 'size')
    op.drop_column('product', 'metal_purity')
    op.drop_column('product', 'weight_grams')
