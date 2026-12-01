import { useTranslation } from 'react-i18next';
import { Button } from '../../components/Button';
import { Dialog } from '../../components/Dialog';
import type { PromotionPiece } from './game-store';

const CHOICES: { piece: PromotionPiece; glyph: string }[] = [
  { piece: 'q', glyph: '♕' },
  { piece: 'r', glyph: '♖' },
  { piece: 'b', glyph: '♗' },
  { piece: 'n', glyph: '♘' },
];

interface PromotionDialogProps {
  open: boolean;
  onChoose: (piece: PromotionPiece) => void;
  /** Closing without choosing puts the pawn back. */
  onCancel: () => void;
}

export function PromotionDialog({ open, onChoose, onCancel }: PromotionDialogProps) {
  const { t } = useTranslation();
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => !next && onCancel()}
      title={t('play.promotion.title')}
      description={t('play.promotion.description')}
    >
      <div className="grid grid-cols-2 gap-3">
        {CHOICES.map(({ piece, glyph }) => (
          <Button
            key={piece}
            variant="secondary"
            size="lg"
            className="min-h-24 flex-col gap-0"
            onClick={() => onChoose(piece)}
          >
            <span aria-hidden className="text-5xl leading-none [font-variant-emoji:text]">
              {glyph}
            </span>
            <span>{t(`play.promotion.${piece}`)}</span>
          </Button>
        ))}
      </div>
    </Dialog>
  );
}
