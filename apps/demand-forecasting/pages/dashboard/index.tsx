import React, { ReactElement } from "react";
import { useForecast } from "@/contexts/forecast-context";
import AppLayout from "@/components/layouts/app-layout";

export default function Dashboard() {
  const { forecastSettings, isLoading } = useForecast();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">
          Demand Forecasting Dashboard
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mt-2">
          Monitor and manage your demand forecasting models and predictions
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
        {/* Active Models Card */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
            Active Models
          </h3>
          <div className="space-y-2">
            {forecastSettings.models
              .filter((model) => model.isActive)
              .map((model) => (
                <div
                  key={model.id}
                  className="flex justify-between items-center"
                >
                  <span className="text-sm text-gray-600 dark:text-gray-400">
                    {model.name}
                  </span>
                  <span className="text-sm font-medium text-green-600">
                    {(model.accuracy * 100).toFixed(1)}%
                  </span>
                </div>
              ))}
          </div>
        </div>

        {/* Forecast Horizon Card */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
            Forecast Horizon
          </h3>
          <div className="text-3xl font-bold text-blue-600">
            {forecastSettings.forecastHorizon}
          </div>
          <div className="text-sm text-gray-600 dark:text-gray-400">
            days ahead
          </div>
        </div>

        {/* Update Frequency Card */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
            Update Frequency
          </h3>
          <div className="text-xl font-semibold text-purple-600 capitalize">
            {forecastSettings.updateFrequency}
          </div>
          <div className="text-sm text-gray-600 dark:text-gray-400">
            model refresh
          </div>
        </div>
      </div>

      {/* Models Overview */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
        <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-6">
          Forecasting Models
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200 dark:border-gray-700">
                <th className="text-left py-3 px-4 font-semibold text-gray-900 dark:text-gray-100">
                  Model Name
                </th>
                <th className="text-left py-3 px-4 font-semibold text-gray-900 dark:text-gray-100">
                  Type
                </th>
                <th className="text-left py-3 px-4 font-semibold text-gray-900 dark:text-gray-100">
                  Accuracy
                </th>
                <th className="text-left py-3 px-4 font-semibold text-gray-900 dark:text-gray-100">
                  Status
                </th>
              </tr>
            </thead>
            <tbody>
              {forecastSettings.models.map((model) => (
                <tr
                  key={model.id}
                  className="border-b border-gray-200 dark:border-gray-700"
                >
                  <td className="py-3 px-4 text-gray-900 dark:text-gray-100">
                    {model.name}
                  </td>
                  <td className="py-3 px-4 text-gray-600 dark:text-gray-400">
                    {model.type}
                  </td>
                  <td className="py-3 px-4">
                    <span className="text-green-600 font-medium">
                      {(model.accuracy * 100).toFixed(1)}%
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`px-2 py-1 rounded-full text-xs font-medium ${
                        model.isActive
                          ? "bg-green-100 text-green-800 dark:bg-green-800 dark:text-green-100"
                          : "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300"
                      }`}
                    >
                      {model.isActive ? "Active" : "Inactive"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

Dashboard.getLayout = function getLayout(page: ReactElement) {
  return <AppLayout>{page}</AppLayout>;
};
