"""merge persian localization migrations

Revision ID: 91946377f295
Revises: b3f1c2a4d5e6, b7e2c9f4a1d8
Create Date: 2026-12-16 18:57:01.908131

"""
from alembic import op
import sqlalchemy as sa
import sqlmodel.sql.sqltypes


# revision identifiers, used by Alembic.
revision = '91946377f295'
down_revision = ('b3f1c2a4d5e6', 'b7e2c9f4a1d8')
branch_labels = None
depends_on = None


def upgrade():
    pass


def downgrade():
    pass
