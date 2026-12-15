"""add user cover photo

Revision ID: 54967c6e00df
"""

from alembic import op
import sqlalchemy as sa


revision = "54967c6e00df"
down_revision = "c2f1685b3a4d"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column(
        "users",
        sa.Column("cover_photo", sa.String(length=500), nullable=True)
    )


def downgrade():
    op.drop_column("users", "cover_photo")
