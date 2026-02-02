import { useState } from "react";
import { Settings } from "lucide-react";

import { Button } from "../button";
import { Dialog, DialogContent, DialogTrigger } from "../dialog";
import { cn } from "../../lib/utils";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@radix-ui/react-popover";
import { InfoIcon } from "../dashboard/info-icon";
import { useTranslation } from "react-i18next";

type RenderSettings = (close: () => void) => React.ReactNode;
type RenderSection = () => React.ReactNode;

export interface AlertsPageLayoutProps {
  /**
   * Renders the alert settings panel. Receives a close callback that should be invoked
   * when the panel needs to be collapsed or the modal needs to be dismissed.
   */
  renderAlertSettings: RenderSettings;
  /**
   * Renders the threshold configuration panel that appears below the alert settings.
   */
  renderThresholdConfiguration?: RenderSection;
  /**
   * Renders the main alert section content.
   */
  renderAlertSection: RenderSection;
  /**
   * Optional className to customize the outermost container.
   */
  className?: string;
  /**
   * Optional className to customize the bordered container around the main alert section.
   */
  mainContentClassName?: string;
  /**
   * Optional className to customize the bordered container around the settings panel when expanded.
   */
  settingsPanelClassName?: string;
  /**
   * Dialog size for the mobile settings experience. Defaults to `lg`.
   */
  settingsDialogSize?: "sm" | "md" | "lg";
}

export function AlertsPageLayout({
  renderAlertSettings,
  renderThresholdConfiguration,
  renderAlertSection,
  className,
  mainContentClassName,
  settingsPanelClassName,
  settingsDialogSize = "lg",
}: AlertsPageLayoutProps) {
  const { t } = useTranslation();
  const [isSettingsCollapsed, setIsSettingsCollapsed] = useState(true);
  const [isSettingsDialogOpen, setIsSettingsDialogOpen] = useState(false);

  const toggleSettings = () => {
    setIsSettingsCollapsed((prev) => !prev);
  };

  const closeSettings = () => {
    setIsSettingsCollapsed(true);
  };

  const renderSettings = () => {
    return (
      <div className="space-y-6">
        {renderAlertSettings(() => setIsSettingsDialogOpen(false))}
        {renderThresholdConfiguration?.()}
      </div>
    );
  };

  const renderButtonTrigger = ({
    ActionComponent,
  }: {
    ActionComponent?: React.ReactNode;
  }) => {

    return (
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-2">
          <h2 className="text-xl font-semibold text-foreground dark:text-text">
            {t("System Alerts")}
          </h2>
          <InfoIcon infoTag="system-alerts" />
        </div>
        {ActionComponent ? ActionComponent : null}
      </div>
    );
  };

  return (
    <div className={cn("space-y-6 pb-8 w-full", className)}>
      {/* Mobile Settings Dialog */}
      <div className="space-y-4  sm:flex md:hidden">
        <div
          className={cn(
            "h-[calc(100vh-9rem)] rounded-lg p-4 md:p-6 bg-white dark:bg-background space-y-4  w-full overflow-x-hidden shadow-none"
          )}
        >
          <Dialog
            open={isSettingsDialogOpen}
            onOpenChange={setIsSettingsDialogOpen}
          >
            {renderButtonTrigger({
              ActionComponent: (
                <div className="flex justify-end">
                  <DialogTrigger asChild>
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-12 w-12 rounded-lg shadow-sm hover:shadow-md border-gray-secondary transition-shadow bg-white dark:bg-background"
                      title="Open Settings"
                    >
                      <Settings className="h-5 w-5" />
                    </Button>
                  </DialogTrigger>
                </div>
              ),
            })}

            <DialogContent
              size={settingsDialogSize}
              mobileFullscreen
              className="bg-white dark:bg-background md:max-h-[85vh] md:overflow-y-auto"
            >
              <div className="space-y-6">{renderSettings()}</div>
            </DialogContent>
          </Dialog>
          {renderAlertSection()}
        </div>
      </div>
      {/* Tablet Settings Popover */}

      <div className="space-y-4 hidden md:flex lg:hidden">
        <div
          className={cn(
            "h-[calc(100vh-9rem)] rounded-lg  p-4 md:p-6 bg-white dark:bg-background space-y-4  w-full overflow-x-hidden shadow-none"
          )}
        >
          <Popover>
            {renderButtonTrigger({
              ActionComponent: (
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-12 w-12 rounded-lg shadow-sm hover:shadow-md border-gray-secondary transition-shadow bg-white dark:bg-background"
                    title="Open Settings"
                  >
                    <Settings className="h-5 w-5" />
                  </Button>
                </PopoverTrigger>
              ),
            })}

            <PopoverContent className=" p-4 shadow rounded-md bg-white dark:bg-background z-50 w-[680px]  max-h-[calc(70vh-9rem)] overflow-y-auto">
              <div className="space-y-6 ">{renderSettings()}</div>
            </PopoverContent>
          </Popover>

          {renderAlertSection()}
        </div>
      </div>
      {/* Desktop Settings Popover */}
      <div className="space-y-4 hidden md:flex lg:hidden">
        <div
          className={cn(
            "h-[calc(100vh-9rem)] rounded-lg  p-4 md:p-6 bg-white dark:bg-background space-y-4  w-full overflow-x-hidden shadow-none"
          )}
        >
          <Popover>
            {renderButtonTrigger({
              ActionComponent: (
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-12 w-12 rounded-lg shadow-sm hover:shadow-md border-gray-secondary transition-shadow bg-white dark:bg-background"
                    title="Open Settings"
                  >
                    <Settings className="h-5 w-5" />
                  </Button>
                </PopoverTrigger>
              ),
            })}

            <PopoverContent className=" p-4 shadow rounded-md bg-white dark:bg-background z-50 w-[680px]  max-h-[calc(70vh-9rem)] overflow-y-auto">
              <div className="space-y-6 ">{renderSettings()}</div>
            </PopoverContent>
          </Popover>

          {renderAlertSection()}
        </div>
      </div>

      {/* Desktop Settings Panel */}
      <div className="hidden lg:flex gap-4">
        <div
          className={cn(
            "transition-all duration-300 ease-in-out",
            isSettingsCollapsed ? "w-12" : "w-[40%] min-w-[400px]"
          )}
        >
          {isSettingsCollapsed ? (
            <div className="flex flex-col items-center">
              <Button
                variant="outline"
                size="icon"
                onClick={toggleSettings}
                className="h-12 w-12 rounded-lg shadow-sm hover:shadow-md border-gray-secondary transition-shadow bg-white dark:bg-background"
                title="Expand Settings"
              >
                <Settings className="h-5 w-5" />
              </Button>
            </div>
          ) : (
            <div
              className={cn(
                "h-[calc(100vh-9rem)] bg-white dark:bg-background border border-gray-secondary rounded-lg shadow-none flex flex-col",
                settingsPanelClassName
              )}
            >
              <div className="flex-1 overflow-y-auto p-4">
                <div className="space-y-6">
                  {renderAlertSettings(closeSettings)}
                  {renderThresholdConfiguration?.()}
                </div>
              </div>
            </div>
          )}
        </div>

        <div
          className={cn(
            "transition-all duration-300 ease-in-out flex-1 min-w-0"
          )}
        >
          <div
            className={cn(
              "w-full p-4 shadow rounded-md bg-white dark:bg-background h-[calc(100vh-9rem)] z-50  overflow-y-auto",
              mainContentClassName
            )}
          >
            {renderButtonTrigger({ ActionComponent: null })}
            {renderAlertSection()}
          </div>
        </div>
      </div>
    </div>
  );
}

export default AlertsPageLayout;
