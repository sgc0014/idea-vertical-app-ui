import { Button } from '@/components/ui/button';
import { ChevronLeft, RefreshCcw } from 'lucide-react';
import { useRouter } from 'next/router';
import { useEffect, useState } from 'react';
import Joyride, { CallBackProps, Step } from 'react-joyride';
import GenerateStarsSvg from '../../../public/images/generateStarsSvg';
import { cn } from '@/lib/utils';
import { EnhancementStatus, useKnowledgeBase } from '@/contexts/knowledge-base-context';

const TOUR_STORAGE_KEY = 'kb-ai-enhancement-tour-seen';
const TOUR_START_DELAY = 1500;

interface EnhancementButtonProps {
  id: string;
  label: string;
  route: string;
  tooltip: {
    title: string;
    description: string;
  };
}

const tourConfig = {
  storageKey: TOUR_STORAGE_KEY,
  autoStart: true,
  startDelay: TOUR_START_DELAY,
  showProgress: false,
  showSkipButton: false,
  continuous: true,
  disableCloseOnEsc: true,
  hideCloseButton: true,
  disableOverlayClose: true,
  debug: false,
};

const joyrideStyles = {
  options: {
    arrowColor: 'white',
    backgroundColor: 'white',
    overlayColor: 'rgba(0, 0, 0, 0.5)',
    primaryColor: '#3541ED',
    textColor: '#111827',
    width: 200,
    zIndex: 10000,
  },
  tooltip: {
    borderRadius: 12,
    boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
    border: '0px 1px solid #E5E7EB',
    position: 'relative' as const,
  },
  tooltipContainer: {
    textAlign: 'left' as const,
  },
  spotlight: {
    borderRadius: 100,
  },
  overlay: {
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
  },
  buttonClose: {
    display: 'none',
  },
  tooltipTitle: {
    fontSize: '14px',
    fontWeight: 500,
    color: '#111827',
  },
  tooltipContent: {
    fontSize: '14px',
    lineHeight: '1.5',
    color: '#6B7280',
    padding: '16px 20px',
  },
  buttonNext: {
    backgroundColor: '#3541ED',
    borderRadius: 8,
    fontSize: '14px',
    fontWeight: 500,
    padding: '8px 16px',
  },
  buttonBack: {
    color: '#6B7280',
    fontSize: '14px',
    fontWeight: 500,
  },
  buttonSkip: {
    color: '#9CA3AF',
    fontSize: '14px',
    fontWeight: 500,
  },
  beacon: {
    backgroundColor: '#3541ED',
  },
  beaconInner: {
    backgroundColor: '#3541ED',
  },
  beaconOuter: {
    backgroundColor: 'rgba(53, 65, 237, 0.3)',
    border: '2px solid rgba(53, 65, 237, 0.5)',
  },
};

const enhancementButtons: EnhancementButtonProps[] = [
  {
    id: 'semantic-enhancement-btn',
    label: 'Add Semantics',
    route: 'semantics',
    tooltip: {
      title: 'Semantics',
      description:
        'Clear semantics improve data interpretation and lead to more accurate queries with AI.',
    },
  },
  {
    id: 'relationship-enhancement-btn',
    label: 'Add Relationships',
    route: 'relationships',
    tooltip: {
      title: 'Relationships',
      description: 'Define relationships to connect your tables and improve query results with AI.',
    },
  },
];

const createTourSteps = (): Step[] => {
  return enhancementButtons.map(button => ({
    target: `#${button.id}`,
    content: (
      <TooltipContent
        title={button.tooltip.title}
        description={button.tooltip.description}
        status="Incomplete"
      />
    ),
    placement: 'bottom' as const,
    disableBeacon: true,
    styles: {
      tooltip: {
        width: 350,
      },
    },
  }));
};

const TooltipContent = ({
  title,
  description,
  status,
}: {
  title: string;
  description: string;
  status: string;
}) => (
  <div className="!text-sm !font-normal !p-0 !-m-5">
    <div className="flex content-center justify-between">
      <h3 className="!font-medium text-gray-900">{title}</h3>
      <div className="bg-error/10 rounded-md px-1 text-error">{status}</div>
    </div>
    <p className="text-gray-700 mt-2">{description}</p>
  </div>
);

const HoverTooltip = ({ title, description }: { title: string; description: string }) => (
  <div className="absolute left-1/2 -translate-x-1/2 top-full mt-4 opacity-0 group-hover:opacity-100 pointer-events-none group-hover:pointer-events-auto transition-all duration-200 ease-in-out transform translate-y-2 group-hover:translate-y-0 z-[9999]">
    <div className="bg-background-second !p-4 rounded-xl shadow-lg border border-gray-200 w-[380px]">
      <div className="!text-sm !font-normal p-4 !-m-5">
        <div className="flex content-center justify-between">
          <h3 className="!font-medium text-gray-900">{title}</h3>
        </div>
        <p className="text-gray-700 mt-2">{description}</p>
      </div>
    </div>
    <div className="absolute left-1/2 -translate-x-1/2 -top-2 w-4 h-4 bg-background-second border-l border-t border-gray-200 transform rotate-45"></div>
  </div>
);

const EnhancementButton = ({
  button,
  knowledgeBaseId,
  router,
  status,
}: {
  button: EnhancementButtonProps;
  knowledgeBaseId: string;
  router: any;
  status: EnhancementStatus;
}) => (
  <div id={button.id} className="relative inline-block group">
    <Button
      variant="outline"
      className="rounded-[100px] hover:bg-brand-primary/20 h-8 bg-gray-100 gap-2"
      onClick={() => router.push(`/dashboard/knowledge-base/${knowledgeBaseId}/${button.route}`)}
    >
      {button.label}
      {status === EnhancementStatus.inComplete && <RefreshCcw className="!size-4 text-[#1BCCFE]" />}
    </Button>
    <HoverTooltip title={button.tooltip.title} description={button.tooltip.description} />
  </div>
);

const useTour = ({ onFinish, onStart }: { onFinish: () => void; onStart: () => void }) => {
  const [run, setRun] = useState(false);

  const handleJoyrideCallback = (data: CallBackProps) => {
    const { status } = data;

    if (status === 'finished' || status === 'skipped') {
      setRun(false);
      onFinish();
      localStorage.setItem(tourConfig.storageKey, 'true');
    }
  };

  useEffect(() => {
    const hasSeenTour = localStorage.getItem(tourConfig.storageKey);

    if (!hasSeenTour && tourConfig.autoStart) {
      onStart();
      const timer = setTimeout(() => {
        setRun(true);
      }, tourConfig.startDelay);

      return () => clearTimeout(timer);
    }
  }, [onStart]);

  return {
    run,
    handleJoyrideCallback,
    hasSeenTour: localStorage.getItem(tourConfig.storageKey) === 'false',
  };
};

const AIEnhancement = ({
  pollingDone,
  className,
}: {
  pollingDone: boolean;
  className?: string;
}) => {
  const router = useRouter();
  const { semanticEnhancementButtonStatus, relationShipEnhancementButtonStatus } =
    useKnowledgeBase();
  const knowledgeBaseId = router.query.knowledge_base as string;

  const [showBar, setShowBar] = useState(true);

  const { run, handleJoyrideCallback } = useTour({
    onFinish: () => {
      setShowBar(false);
    },
    onStart: () => {
      setShowBar(true);
    },
  });

  if (!knowledgeBaseId) {
    return null;
  }

  return (
    <div
      className={cn(
        'w-fit pl-4 pr-1 bg-background-first rounded-[100px] border border-gray-200 flex justify-start items-center shadow gap-2 text-sm font-medium text-gray-900',
        pollingDone ? 'opacity-100' : 'opacity-60',
        'transition-all duration-300 ease-in-out',
        className
      )}
    >
      <div
        onClick={() => setShowBar(!showBar)}
        className="gap-2 flex flex-shrink-0 items-center cursor-pointer"
      >
        <GenerateStarsSvg /> Enhance with AI
        <ChevronLeft
          className={cn(
            '!size-4 mx-2 text-gray-900',
            'transition-transform duration-300 ease-in-out',
            !showBar ? 'rotate-180' : 'rotate-0'
          )}
        />
      </div>

      <div
        className={cn(
          'flex items-center gap-2',
          'transition-all duration-3000 ',
          showBar ? 'opacity-100 scale-100' : 'opacity-0 scale-0'
        )}
      >
        {enhancementButtons.map((button, index) => (
          <div
            key={button.id}
            className={cn('items-center gap-2 flex-shrink-0', showBar ? 'flex' : 'hidden')}
          >
            <EnhancementButton
              status={
                button?.label?.toLowerCase().includes('relationship')
                  ? relationShipEnhancementButtonStatus
                  : semanticEnhancementButtonStatus
              }
              button={button}
              knowledgeBaseId={knowledgeBaseId}
              router={router}
            />
            {index < enhancementButtons.length - 1 && <div className="h-4 w-[2px] bg-gray-200" />}
          </div>
        ))}
      </div>

      <Joyride
        steps={createTourSteps()}
        run={pollingDone ? run : false}
        continuous={tourConfig.continuous}
        showProgress={tourConfig.showProgress}
        showSkipButton={tourConfig.showSkipButton}
        hideCloseButton={tourConfig.hideCloseButton}
        disableCloseOnEsc={tourConfig.disableCloseOnEsc}
        disableOverlayClose={tourConfig.disableOverlayClose}
        callback={handleJoyrideCallback}
        styles={joyrideStyles}
        locale={{
          back: 'Back',
          close: 'Close',
          last: 'Close',
          next: 'Next',
          skip: 'Skip',
        }}
        floaterProps={{
          styles: {
            arrow: {
              length: 8,
              spread: 12,
            },
          },
        }}
      />
    </div>
  );
};

export default AIEnhancement;
