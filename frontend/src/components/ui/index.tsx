import type { ComponentProps, ReactNode } from 'react';
import { Dialog, Progress as ProgressPrimitive, Slot, AlertDialog } from 'radix-ui';
import { cva, type VariantProps } from 'class-variance-authority';
import './controls.css';

const buttonVariants = cva('ui-button', {
  variants: {
    variant: {
      default: 'primary',
      outline: 'outline',
      ghost: 'ghost',
      destructive: 'danger',
      custom: null,
    },
    size: { default: 'regular', icon: 'icon-only', custom: null },
  },
  defaultVariants: { variant: 'custom', size: 'custom' },
});

export function Button({
  className,
  variant,
  size,
  asChild,
  ...props
}: ComponentProps<'button'> & VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : 'button';
  return (
    <Comp data-slot="button" className={buttonVariants({ variant, size, className })} {...props} />
  );
}

export function Input({ type, ...props }: ComponentProps<'input'>) {
  return <input data-slot="input" type={type} aria-label={props.placeholder} {...props} />;
}

export function NativeSelect(props: ComponentProps<'select'>) {
  return <select data-slot="native-select" {...props} />;
}

export function Progress({
  value,
  indicatorClass,
  ...props
}: ComponentProps<typeof ProgressPrimitive.Root> & { indicatorClass: string }) {
  return (
    <ProgressPrimitive.Root data-slot="progress" value={value} {...props}>
      <ProgressPrimitive.Indicator
        className={indicatorClass}
        style={{ width: (value ?? 0) + '%' }}
      />
    </ProgressPrimitive.Root>
  );
}

export function Modal({
  children,
  overlay,
  className,
  onClose,
}: {
  children: ReactNode;
  overlay: string;
  className: string;
  onClose: () => void;
}) {
  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className={overlay}>
          <Dialog.Content
            data-slot="dialog-content"
            className={className}
            aria-describedby={undefined}
          >
            {children}
          </Dialog.Content>
        </Dialog.Overlay>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export const DialogTitle = Dialog.Title;

export function ConfirmCancel({
  children,
  title,
  onConfirm,
}: {
  children: ReactNode;
  title: string;
  onConfirm: () => void;
}) {
  return (
    <AlertDialog.Root>
      <AlertDialog.Trigger asChild>{children}</AlertDialog.Trigger>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="confirm-overlay">
          <AlertDialog.Content className="confirm-panel">
            <AlertDialog.Title>Ακύρωση κράτησης</AlertDialog.Title>
            <AlertDialog.Description>
              Θέλετε σίγουρα να ακυρώσετε την κράτηση για «{title}»;
            </AlertDialog.Description>
            <div>
              <AlertDialog.Cancel asChild>
                <Button variant="outline" size="default">
                  Πίσω
                </Button>
              </AlertDialog.Cancel>
              <AlertDialog.Action asChild>
                <Button variant="destructive" size="default" onClick={onConfirm}>
                  Ακύρωση κράτησης
                </Button>
              </AlertDialog.Action>
            </div>
          </AlertDialog.Content>
        </AlertDialog.Overlay>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
