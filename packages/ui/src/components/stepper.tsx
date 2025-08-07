import { cn } from '@/lib/utils';
import { cva, type VariantProps } from 'class-variance-authority';
import { CheckCircle } from 'lucide-react';
import * as React from 'react';

const stepContainerVariants = cva('flex items-center', {
  variants: {
    orientation: {
      horizontal: 'flex-row w-full justify-between',
      vertical: 'flex-col h-full items-start space-y-4',
    },
  },
  defaultVariants: {
    orientation: 'horizontal',
  },
});

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const stepVariants = cva('flex items-center gap-2', {
  variants: {
    orientation: {
      horizontal: 'flex-col',
      vertical: 'flex-row',
    },
  },
  defaultVariants: {
    orientation: 'horizontal',
  },
});

const stepCircleVariants = cva(
  'flex items-center justify-center rounded-full text-center font-medium transition-all',
  {
    variants: {
      size: {
        default: 'size-[56px] text-2xl',
        sm: 'size-8 text-sm',
        lg: 'size-12 text-lg',
      },
      variant: {
        active: 'bg-gradient-to-r from-[#4E22FF] to-[#1BCCFE] text-white',
        default: 'bg-gray-100 text-[#9CA3AF]',
        completed: 'bg-[#10B98133] text-primary-foreground',
      },
    },
    defaultVariants: {
      size: 'default',
      variant: 'default',
    },
  }
);

const connectorVariants = cva('flex-1 transition-all rounded-3xl', {
  variants: {
    orientation: {
      horizontal: 'h-[4px] my-0 mx-8',
      vertical: 'w-[3px] mx-4 min-h-[2rem]',
    },
    state: {
      incomplete: 'bg-muted-foreground/30',
      complete: 'bg-muted-foreground/30',
    },
  },
  defaultVariants: {
    orientation: 'horizontal',
    state: 'incomplete',
  },
});

interface StepIndicatorProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof stepCircleVariants> {
  stepNumber: number | React.ReactNode;
  isCompleted?: boolean;
}

const StepIndicator = React.forwardRef<HTMLDivElement, StepIndicatorProps>(
  ({ className, stepNumber, variant, size, isCompleted, ...props }, ref) => {
    return (
      <div ref={ref} className={cn(stepCircleVariants({ variant, size, className }))} {...props}>
        {isCompleted ? <CheckCircle className="text-[#10B981] size-5" /> : stepNumber}
      </div>
    );
  }
);
StepIndicator.displayName = 'StepIndicator';

const StepConnector = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement> & VariantProps<typeof connectorVariants>
>(({ className, orientation, state, ...props }, ref) => {
  return (
    <div
      ref={ref}
      className={cn(connectorVariants({ orientation, state, className }))}
      {...props}
    />
  );
});
StepConnector.displayName = 'StepConnector';

interface StepperContextValue {
  activeStep: number;
  setActiveStep: (step: number) => void;
  totalSteps: number;
}

const StepperContext = React.createContext<StepperContextValue | undefined>(undefined);

function useStepperContext(): StepperContextValue {
  const context = React.useContext(StepperContext);
  if (!context) {
    throw new Error('Stepper compound components must be used within a Stepper component');
  }
  return context;
}

type StepTitleProps = React.HTMLAttributes<HTMLDivElement>;

const StepTitle = React.forwardRef<HTMLDivElement, StepTitleProps>(
  ({ className, children, ...props }, ref) => {
    return (
      <div ref={ref} className={cn('mb-4', className)} {...props}>
        {children}
      </div>
    );
  }
);
StepTitle.displayName = 'StepTitle';

type StepBodyProps = React.HTMLAttributes<HTMLDivElement>;

const StepBody = React.forwardRef<HTMLDivElement, StepBodyProps>(
  ({ className, children, ...props }, ref) => {
    return (
      <div ref={ref} className={cn('', className)} {...props}>
        {children}
      </div>
    );
  }
);
StepBody.displayName = 'StepBody';

type StepFooterProps = React.HTMLAttributes<HTMLDivElement>;

const StepFooter = React.forwardRef<HTMLDivElement, StepFooterProps>(
  ({ className, children, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn('flex justify-end items-center gap-3 mt-6', className)}
        {...props}
      >
        {children}
      </div>
    );
  }
);
StepFooter.displayName = 'StepFooter';

interface StepProps extends React.HTMLAttributes<HTMLDivElement> {
  title?: string;
  description?: string;
  icon?: React.ReactNode;
}

const Step = React.forwardRef<HTMLDivElement, StepProps>(
  ({ className, children, ...props }, ref) => {
    return (
      <div ref={ref} className={cn(className)} {...props}>
        {children}
      </div>
    );
  }
);
Step.displayName = 'Step';

interface StepNavItemProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
  title?: string;
  description?: string;
  icon?: React.ReactNode;
  isActive: boolean;
  isCompleted: boolean;
  stepNumber: number;
  showConnector: boolean;
}

const StepNavItem: React.FC<StepNavItemProps> = ({
  className,
  title,
  description,
  icon,
  isActive,
  isCompleted,
  stepNumber,
  showConnector = true,
  ...props
}) => {
  return (
    <div className={cn('flex items-center', showConnector ? 'flex-1' : '', className)} {...props}>
      <div className="flex flex-col items-center z-10">
        <StepIndicator
          variant={isActive ? 'active' : isCompleted ? 'completed' : 'default'}
          stepNumber={icon || stepNumber}
          isCompleted={isCompleted}
        />
        {(title || description) && (
          <div className="mt-2 text-center">
            {title && (
              <div
                className={cn(
                  'text-sm font-medium',
                  isActive ? 'text-foreground font-semibold' : 'text-muted-foreground'
                )}
              >
                {title}
              </div>
            )}
            {description && <div className="mt-1 text-xs text-muted-foreground">{description}</div>}
          </div>
        )}
      </div>
      {showConnector && (
        <StepConnector
          orientation="horizontal"
          state={isCompleted ? 'complete' : 'incomplete'}
          className="w-full min-w-[20px]"
        />
      )}
    </div>
  );
};

export interface StepperProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof stepContainerVariants> {
  defaultStep?: number;
  onStepChange?: (step: number) => void;
  containerClassName?: string;
  totalSteps: number;
  children: React.ReactNode;
  showHeader?: boolean;
}

const Stepper = React.forwardRef<HTMLDivElement, StepperProps>(
  (
    {
      className,
      orientation,
      defaultStep = 0,
      onStepChange,
      containerClassName,
      totalSteps,
      showHeader = true,
      children,
      ...props
    },
    ref
  ) => {
    const [activeStep, setActiveStep] = React.useState(defaultStep);

    const childrenArray = React.Children.toArray(children).filter(
      (child): child is React.ReactElement<StepProps> =>
        React.isValidElement(child) && child.type === Step
    );

    const handleNext = React.useCallback(() => {
      const nextStep = Math.min(activeStep + 1, totalSteps - 1);
      setActiveStep(nextStep);
      onStepChange?.(nextStep);
    }, [activeStep, totalSteps, onStepChange]);

    const handleBack = React.useCallback(() => {
      const prevStep = Math.max(activeStep - 1, 0);
      setActiveStep(prevStep);
      onStepChange?.(prevStep);
    }, [activeStep, onStepChange]);

    // get title and description
    const navigationSteps = childrenArray.map(child => {
      const childProps = child.props;
      return {
        title: childProps.title,
        description: childProps.description,
        icon: childProps.icon,
      };
    });

    // fill in empty steps
    while (navigationSteps.length < totalSteps) {
      navigationSteps.push({
        title: undefined,
        description: undefined,
        icon: undefined,
      });
    }

    React.useEffect(() => {
      setActiveStep(defaultStep);
    }, [defaultStep]);

    return (
      <StepperContext.Provider value={{ activeStep, setActiveStep, totalSteps }}>
        <div className="space-y-6 w-full">
          {showHeader && (
            <div
              ref={ref}
              className={cn(stepContainerVariants({ orientation, className }))}
              {...props}
            >
              {navigationSteps.map((step, index) => (
                <StepNavItem
                  key={index}
                  title={step.title}
                  description={step.description}
                  icon={step.icon}
                  isActive={activeStep === index}
                  isCompleted={activeStep > index}
                  stepNumber={index + 1}
                  showConnector={index < navigationSteps.length - 1}
                />
              ))}
            </div>
          )}

          <div className={cn(' w-full', containerClassName)}>
            {childrenArray.map((child, index) => {
              if (index !== activeStep) return null;

              let updatedChild = child;
              const hasExplicitFooter = React.Children.toArray(child.props.children).some(
                childEl => React.isValidElement(childEl) && childEl.type === StepFooter
              );

              if (!hasExplicitFooter) {
                updatedChild = React.cloneElement(child, {
                  children: [
                    ...React.Children.toArray(child.props.children),
                    <StepFooter key="default-footer">
                      {index > 0 && (
                        <Button variant="outline" className="border-none" onClick={handleBack}>
                          Back
                        </Button>
                      )}
                      {index < totalSteps - 1 ? (
                        <Button onClick={handleNext}>
                          {navigationSteps[index + 1]?.title
                            ? `Next: ${navigationSteps[index + 1].title}`
                            : 'Next'}
                        </Button>
                      ) : (
                        <Button onClick={handleNext}>Complete</Button>
                      )}
                    </StepFooter>,
                  ],
                });
              }

              return (
                <div key={index} className="transition-opacity duration-300 block opacity-100">
                  {updatedChild}
                </div>
              );
            })}
          </div>
        </div>
      </StepperContext.Provider>
    );
  }
);
Stepper.displayName = 'Stepper';

// Use button from your UI library or keep the simplified version
const Button = React.forwardRef<
  HTMLButtonElement,
  React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'default' | 'outline' }
>(({ className, variant = 'default', ...props }, ref) => {
  return (
    <button
      ref={ref}
      className={cn(
        'inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:opacity-50',
        variant === 'default'
          ? 'bg-primary text-primary-foreground hover:bg-primary/90'
          : 'border border-input hover:bg-accent hover:text-accent-foreground',
        'h-10 px-4 py-2',
        className
      )}
      {...props}
    />
  );
});
Button.displayName = 'Button';

export {
  Step,
  StepBody,
  StepConnector,
  StepFooter,
  StepIndicator,
  Stepper,
  StepTitle,
  useStepperContext,
};
