// AlertsHistorySection.tsx
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AlertTriangle, Check, Clock, Info } from "lucide-react";



export default function AlertsHistorySection() {

  return (
    <div className="bg-white dark:bg-background rounded-lg border border-gray-200 p-6 mt-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-semibold text-gray-900">
                Recent Alert History
              </h3>
              <Button
                variant="outline"
                size="sm"
                className="flex items-center gap-2"
              >
                <Clock className="h-4 w-4" />
                View All
              </Button>
            </div>

            <div className="space-y-4">
              {/* First Alert - Critical */}
              <div className="flex items-start gap-3 p-4 bg-transparent border border-border rounded-lg">
                <div className="flex-shrink-0 mt-1">
                  <AlertTriangle className="h-5 w-5 text-red-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 mb-1">
                    Lot 5P2-464: Grading yield -6.6% exceeded threshold
                  </p>
                  <p className="text-xs text-gray-500">2 hours ago</p>
                </div>
                <Badge
                  variant="secondary"
                  className="bg-blue-100 text-blue-800 border-blue-200"
                >
                  resolved
                </Badge>
              </div>

              {/* Second Alert - Warning */}
              <div className="flex items-start gap-3 p-4  border border-border rounded-lg">
                <div className="flex-shrink-0 mt-1">
                  <AlertTriangle className="h-5 w-5 text-orange-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 mb-1">
                    Soaking process duration extended for Lot 5P2-464
                  </p>
                  <p className="text-xs text-gray-500">4 hours ago</p>
                </div>
                <Badge
                  variant="secondary"
                  className="bg-gray-100 text-gray-700 border-gray-200"
                >
                  acknowledged
                </Badge>
              </div>

              {/* Third Alert - Info */}
              <div className="flex items-start gap-3 p-4  border border-border rounded-lg">
                <div className="flex-shrink-0 mt-1">
                  <Check className="h-5 w-5 text-green-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 mb-1">
                    Customer PO AZ22221 mapping completed successfully
                  </p>
                  <p className="text-xs text-gray-500">6 hours ago</p>
                </div>
                <Badge
                  variant="secondary"
                  className="bg-gray-100 text-gray-700 border-gray-200"
                >
                  info
                </Badge>
              </div>
            </div>
          </div>
  );
}
