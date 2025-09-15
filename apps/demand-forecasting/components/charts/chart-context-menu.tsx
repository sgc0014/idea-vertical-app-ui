import React from 'react';
import { Download, Image, MoreHorizontal } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import * as echarts from 'echarts';
import { useToast } from '@/hooks/use-toast';

interface ChartContextMenuProps {
  chartInstance: echarts.EChartsType | null;
}

export const ChartContextMenu: React.FC<ChartContextMenuProps> = ({ chartInstance }) => {
  const { toast } = useToast();

  const handleSaveAsPNG = () => {
    if (chartInstance) {
      const dataURL = chartInstance.getDataURL({
        type: 'png',
        pixelRatio: 2,
        backgroundColor: '#fff',
      });

      const link = document.createElement('a');
      link.download = 'chart.png';
      link.href = dataURL;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const handleSaveAsSVG = () => {
    if (chartInstance) {
      // Create a temporary container for SVG export
      const tempContainer = document.createElement('div');
      tempContainer.style.width = chartInstance.getWidth() + 'px';
      tempContainer.style.height = chartInstance.getHeight() + 'px';
      tempContainer.style.position = 'absolute';
      tempContainer.style.left = '-9999px';
      document.body.appendChild(tempContainer);

      try {
        // Create a new chart instance with SVG renderer
        const svgChart = echarts.init(tempContainer, undefined, {
          renderer: 'svg',
          useDirtyRect: false,
        });

        // Get the current options and apply them to the SVG chart
        const options = chartInstance.getOption();
        svgChart.setOption(options);

        // Get the SVG data URL
        const dataURL = svgChart.getDataURL({
          type: 'svg',
          backgroundColor: '#fff',
        });

        // Create and trigger download
        const link = document.createElement('a');
        link.download = 'chart.svg';
        link.href = dataURL;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        // Clean up
        svgChart.dispose();
        document.body.removeChild(tempContainer);
      } catch (error) {
        console.error('Error generating SVG:', error);
        toast({
          variant: 'destructive',
          title: 'Error',
          description: 'Failed to generate SVG chart',
        });
        document.body.removeChild(tempContainer);
      }
    }
  };

  const handleCopyImage = async () => {
    if (chartInstance) {
      const dataURL = chartInstance.getDataURL({
        type: 'png',
        pixelRatio: 2,
        backgroundColor: '#fff',
      });

      try {
        const response = await fetch(dataURL);
        const blob = await response.blob();
        await navigator.clipboard.write([
          new ClipboardItem({
            [blob.type]: blob,
          }),
        ]);
        toast({
          title: 'Success',
          description: 'Chart copied to clipboard',
        });
      } catch (err) {
        console.error('Failed to copy image:', err);
        toast({
          variant: 'destructive',
          title: 'Error',
          description: 'Failed to copy chart to clipboard',
        });
      }
    }
  };

  return (
    <div className="absolute top-2 right-2 z-10">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className="h-8 w-8">
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={handleSaveAsPNG}>
            <Download className="mr-2 h-4 w-4" />
            Save as PNG
          </DropdownMenuItem>
          <DropdownMenuItem onClick={handleSaveAsSVG}>
            <Download className="mr-2 h-4 w-4" />
            Save as SVG
          </DropdownMenuItem>
          <DropdownMenuItem onClick={handleCopyImage}>
            {/* eslint-disable-next-line jsx-a11y/alt-text*/}
            <Image className="mr-2 h-4 w-4" />
            Copy Image
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
};
