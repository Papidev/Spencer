"""Queue unconfirmed products so plain generic labels can be confirmed automatically."""

from alembic import op

revision = "0007"
down_revision = "0006"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute("""
        UPDATE products
        SET category_status = 'pending', category_attempts = 0, category_after = 0
        WHERE reviewed = 0 AND manual_fields NOT LIKE '%"name"%'
          AND category_status IN ('done', 'not_found')
    """)


def downgrade() -> None:
    pass
