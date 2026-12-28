"""Brand-owned standalone images and optional generation product context

Revision ID: d4f1a2b3c5e7
Revises: c7d1e5f9a2b4
Create Date: 2026-12-27 10:00:00.000000

"""

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'd4f1a2b3c5e7'
down_revision = 'c7d1e5f9a2b4'
branch_labels = None
depends_on = None


def upgrade():
    # Standalone originals: the brand owns every source image; the product
    # association becomes optional organizational grouping.
    op.add_column(
        'productimage',
        sa.Column('brand_id', sa.Uuid(), nullable=True),
    )
    op.add_column(
        'productimage',
        sa.Column('sort_order', sa.Integer(), nullable=False, server_default=sa.text('0')),
    )
    op.execute(
        """
        UPDATE productimage
        SET brand_id = product.brand_id,
            sort_order = ranked.rn
        FROM product,
             (SELECT
                  id,
                  ROW_NUMBER() OVER (
                      PARTITION BY product_id
                      ORDER BY created_at, id
                  ) - 1 AS rn
              FROM productimage) AS ranked
        WHERE productimage.product_id = product.id
          AND productimage.id = ranked.id
        """
    )
    # Backfilled rows must all have resolved a brand.
    op.alter_column('productimage', 'brand_id', nullable=False)
    op.create_foreign_key(
        'fk_productimage_brand_id_brand',
        'productimage',
        'brand',
        ['brand_id'],
        ['id'],
        ondelete='CASCADE',
    )
    op.create_index('ix_productimage_brand_id', 'productimage', ['brand_id'])
    op.alter_column(
        'productimage',
        'product_id',
        existing_type=sa.Uuid(),
        nullable=True,
    )
    # Unassigning an image from its product keeps the upload and its
    # historical generation references.
    op.drop_constraint('productimage_product_id_fkey', 'productimage', type_='foreignkey')
    op.create_foreign_key(
        'productimage_product_id_fkey',
        'productimage',
        'product',
        ['product_id'],
        ['id'],
        ondelete='SET NULL',
    )

    # Generations may run without any product (Quick Studio) and without an
    # active brand profile (neutral defaults).
    op.alter_column(
        'generationrequest',
        'product_id',
        existing_type=sa.Uuid(),
        nullable=True,
    )
    # Deleting a product must never erase its generation history.
    op.drop_constraint(
        'generationrequest_product_id_fkey', 'generationrequest', type_='foreignkey'
    )
    op.create_foreign_key(
        'generationrequest_product_id_fkey',
        'generationrequest',
        'product',
        ['product_id'],
        ['id'],
        ondelete='SET NULL',
    )
    op.alter_column(
        'generationrequest',
        'brand_profile_id',
        existing_type=sa.Uuid(),
        nullable=True,
    )
    # Client-generated identity for duplicate-request protection.
    op.add_column(
        'generationrequest',
        sa.Column('client_request_id', sa.Uuid(), nullable=True),
    )
    op.create_index(
        'ix_generationrequest_client_request_id',
        'generationrequest',
        ['client_request_id'],
    )

    # Current product association of a generated asset, independent of the
    # generation's original product context. Backfilled from the request.
    op.add_column(
        'generatedasset',
        sa.Column('product_id', sa.Uuid(), nullable=True),
    )
    op.execute(
        """
        UPDATE generatedasset
        SET product_id = generationrequest.product_id
        FROM generationrequest
        WHERE generatedasset.generation_request_id = generationrequest.id
        """
    )
    op.create_foreign_key(
        'fk_generatedasset_product_id_product',
        'generatedasset',
        'product',
        ['product_id'],
        ['id'],
        ondelete='SET NULL',
    )
    op.create_index('ix_generatedasset_product_id', 'generatedasset', ['product_id'])


def downgrade():
    op.drop_index('ix_generatedasset_product_id', table_name='generatedasset')
    op.drop_constraint('fk_generatedasset_product_id_product', 'generatedasset', type_='foreignkey')
    op.drop_column('generatedasset', 'product_id')

    op.drop_index('ix_generationrequest_client_request_id', table_name='generationrequest')
    op.drop_column('generationrequest', 'client_request_id')
    op.alter_column(
        'generationrequest',
        'brand_profile_id',
        existing_type=sa.Uuid(),
        nullable=False,
    )
    op.drop_constraint(
        'generationrequest_product_id_fkey', 'generationrequest', type_='foreignkey'
    )
    op.create_foreign_key(
        'generationrequest_product_id_fkey',
        'generationrequest',
        'product',
        ['product_id'],
        ['id'],
        ondelete='CASCADE',
    )
    op.alter_column(
        'generationrequest',
        'product_id',
        existing_type=sa.Uuid(),
        nullable=False,
    )

    op.alter_column('productimage', 'sort_order', server_default=None)
    op.drop_constraint('productimage_product_id_fkey', 'productimage', type_='foreignkey')
    op.create_foreign_key(
        'productimage_product_id_fkey',
        'productimage',
        'product',
        ['product_id'],
        ['id'],
        ondelete='CASCADE',
    )
    op.alter_column(
        'productimage',
        'product_id',
        existing_type=sa.Uuid(),
        nullable=False,
    )
    op.drop_index('ix_productimage_brand_id', table_name='productimage')
    op.drop_constraint('fk_productimage_brand_id_brand', 'productimage', type_='foreignkey')
    op.drop_column('productimage', 'sort_order')
    op.drop_column('productimage', 'brand_id')
