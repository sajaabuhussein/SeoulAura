import { MAX_QTY, MIN_QTY } from '../../domain/cart/cart.ts';

interface QuantityStepperProps {
  /** Product name, used in the button labels ("Decrease quantity of X"). */
  readonly name: string;
  readonly qty: number;
  readonly onChange: (qty: number) => void;
}

const BUTTON = 'h-[36px] w-[36px] cursor-pointer border-0 bg-transparent p-0 text-[18px] text-wine aria-disabled:cursor-default aria-disabled:opacity-40';

/** Compact − / + control for cart lines; bounded to 1..10, the bounds are announced via `aria-disabled`. */
export function QuantityStepper({ name, qty, onChange }: QuantityStepperProps) {
  return (
    <div role="group" aria-label={`Quantity of ${name}`} className="box-border flex h-[38px] items-center rounded-full border-[1.5px] border-solid border-wine">
      <button
        type="button"
        aria-label={`Decrease quantity of ${name}`}
        aria-disabled={qty <= MIN_QTY}
        className={BUTTON}
        onClick={() => {
          if (qty > MIN_QTY) onChange(qty - 1);
        }}
      >
        −
      </button>
      <span aria-live="polite" className="min-w-[24px] text-center text-[14px] font-bold">{qty}</span>
      <button
        type="button"
        aria-label={`Increase quantity of ${name}`}
        aria-disabled={qty >= MAX_QTY}
        className={BUTTON}
        onClick={() => {
          if (qty < MAX_QTY) onChange(qty + 1);
        }}
      >
        +
      </button>
    </div>
  );
}
