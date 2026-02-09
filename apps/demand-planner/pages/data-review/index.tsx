import React, { ReactElement } from "react";
import DashboardLayout from "@/components/layouts/dashboard-layout";

export default function DataReviewPage() {
  return (
    <div className="w-full">
      <h1 className="text-2xl font-bold mb-4">Data Review</h1>
      <p className="text-gray-500 mb-6">
        Review data quality and validate sources
      </p>
      <div className="bg-white dark:bg-gray-900 rounded-lg p-6">
        <p className="text-gray-600 dark:text-gray-400">
          Data review content will be displayed here.
        </p>
      </div>
    </div>
  );
}

DataReviewPage.getLayout = function getLayout(page: ReactElement) {
  return <DashboardLayout>{page}</DashboardLayout>;
};

