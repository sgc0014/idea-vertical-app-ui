import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
  SidebarTrigger,
  useSidebar,
} from '@/components/ui/sidebar';
import { Tooltip } from '@/components/ui/tooltip';
import { ExtraSmall } from '@/components/ui/typography';
import {
  DatabaseColumnType,
  DatabaseNode,
  useKnowledgeBase,
} from '@/contexts/knowledge-base-context';
import { cn } from '@/lib/utils';
import { ChevronDown, ChevronUp, Database, Key, RefreshCw, Search } from 'lucide-react';
import { useRef, useState } from 'react';
import DatabaseAddSvg from '../../../public/images/knowledgebase/databaseAddSvg';
import StringSvg from '../../../public/images/knowledgebase/stringSvg';
import IntSvg from '../../../public/images/knowledgebase/intSvg';
import CalendarSvg from '../../../public/images/knowledgebase/calendarSvg';
import { useReactFlow, useViewport } from '@xyflow/react';

export function KnowledgebaseSidebar() {
  const { state, isMobile } = useSidebar();
  const { setShowAddModelDialog, nodes } = useKnowledgeBase();
  const isCollapsed = !isMobile && state === 'collapsed';
  const sidebarRef = useRef<HTMLDivElement>(null);
  const [searchQuery, setSearchQuery] = useState('');

  // State to manage expanded table items
  const [expandedItems, setExpandedItems] = useState<string[]>([]);
  const reactFlowInstance = useReactFlow();
  const { zoom } = useViewport();

  const toggleItem = (tableName: string, node: DatabaseNode) => {
    setExpandedItems(prev => {
      if (prev.includes(tableName)) {
        return prev.filter(item => item !== tableName);
      }

      return [...prev, tableName];
    });
    //center the node without changing zoom
    const width = node.width ?? 250;
    const height = node.height ?? 100;
    reactFlowInstance.setCenter(node.position.x + width / 2, node.position.y + height / 2, {
      zoom, // keep current zoom
      duration: 800,
    });
  };

  const handleAddModel = () => {
    setShowAddModelDialog(true);
  };

  const filteredNodes = nodes?.filter((node: DatabaseNode) =>
    node.data.label.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getColumnType = (type: string): DatabaseColumnType => {
    if (type.includes(DatabaseColumnType.VARCHAR)) return DatabaseColumnType.VARCHAR;
    if (type.includes(DatabaseColumnType.INT)) return DatabaseColumnType.INT;
    if (type.includes(DatabaseColumnType.TIMESTAMP)) return DatabaseColumnType.TIMESTAMP;
    if (type.includes(DatabaseColumnType.UUID)) return DatabaseColumnType.UUID;
    return DatabaseColumnType.OTHER;
  };

  const RenderIcon = ({ title, type }: { title: string; type: string }) => {
    const columnType = getColumnType(type);

    switch (columnType) {
      case DatabaseColumnType.VARCHAR:
        return (
          <div className="inline-flex gap-2 pl-1 pr-1">
            <StringSvg
              width={16}
              height={16}
              color="currentColor"
              className="inline-block text-text"
            />
            <span className="text-sm text-gray-900">{title}</span>
          </div>
        );
      case DatabaseColumnType.INT:
        return (
          <div className="inline-flex gap-2 pl-1 pr-1">
            <IntSvg
              width={16}
              height={16}
              color="currentColor"
              className="inline-block text-text"
            />
            <span className="text-sm text-gray-900">{title}</span>
          </div>
        );
      case DatabaseColumnType.TIMESTAMP:
        return (
          <div className="inline-flex gap-2 pl-1 pr-1">
            <CalendarSvg
              width={16}
              height={16}
              color="currentColor"
              className="inline-block text-text"
            />
            <span className="text-sm text-gray-900">{title}</span>
          </div>
        );
      default:
        return (
          <div className="inline-flex gap-2 pl-1 pr-1">
            <IntSvg
              width={16}
              height={16}
              color="currentColor"
              className="inline-block text-text"
            />
            <span className="text-sm text-gray-900">{title}</span>
          </div>
        );
    }
  };
  return (
    <>
      <Sidebar collapsible="icon" className="left-auto z-0" ref={sidebarRef}>
        <SidebarHeader className={cn('mt-12', isCollapsed && 'pt-4')}>
          <SidebarMenu>
            <SidebarMenuItem className={cn(isCollapsed && 'flex items-center justify-center')}>
              {isCollapsed && (
                <Tooltip side="right" message={<p>Expand</p>}>
                  <SidebarTrigger className="mt-0.5" />
                </Tooltip>
              )}
            </SidebarMenuItem>
          </SidebarMenu>
          <SidebarMenu>
            <SidebarMenuItem className={cn(isCollapsed && 'flex items-center justify-center')}>
              <div className="flex mt-2 items-center justify-between gap-2 group-data-[collapsible=icon]:hidden group-data-[state=collapsed]:px-5">
                <ExtraSmall>Models</ExtraSmall>
                <div className="flex items-center gap-6">
                  <Button variant="icon_ghost" size="icon_small">
                    <RefreshCw size={'20px'} />
                  </Button>
                  <Button variant="icon_ghost" size="icon_small" onClick={handleAddModel}>
                    <DatabaseAddSvg
                      color="currentColor"
                      width={20}
                      height={20}
                      className="inline-block text-text"
                    />
                  </Button>
                  <Tooltip side="bottom" message={<p>Minimize</p>}>
                    <SidebarTrigger className="icon_small size-5" />
                  </Tooltip>
                </div>
              </div>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarHeader>

        {!isCollapsed && (
          <SidebarContent className="p-2">
            <div className="mb-1">
              <div className="relative">
                <Search className="absolute left-2.5 top-1.5 !h-4 !w-4 text-gray-900" />
                <Input
                  type="search"
                  placeholder="Search for models"
                  className="w-full rounded-full !h-7 bg-background pl-8"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                />
              </div>
            </div>
            {/* List of Tables/Models */}
            <div className="flex flex-col mt-3">
              {filteredNodes?.map((node: DatabaseNode) => (
                <div
                  key={node.id}
                  className={cn(
                    'group flex flex-col rounded-md px-2 content-center transition-all duration-300 hover:bg-muted/50',
                    expandedItems.includes(node.id) ? 'h-fit' : 'h-10'
                  )}
                >
                  <div
                    className="flex cursor-pointer items-center justify-between"
                    onClick={() => toggleItem(node.id, node)}
                  >
                    <div className="flex items-center gap-2">
                      <Database className="w-4 h-4 text-text flex-shrink-0" />
                      <Tooltip side="right" message={node.data.semanticData.db_table_semantic.id}>
                        <span className="text-sm text-gray-900 truncate max-w-[150px]">
                          {node.data.semanticData.db_table_semantic.properties?.alias?.replace(
                            'alias:',
                            ''
                          ) || node.data?.label}
                        </span>
                      </Tooltip>
                    </div>
                    {expandedItems.includes(node.id) ? (
                      <ChevronUp className="text-gray-500" size={'20px'} />
                    ) : (
                      <ChevronDown className="text-gray-500" size={'20px'} />
                    )}
                  </div>
                  {/* Columns List */}
                  {expandedItems.includes(node.id) && node.data.schema && (
                    <div className="ml-3 my-2 flex flex-col gap-1 border-l pl-2">
                      {node.data.schema.map((column, index) => (
                        <div
                          key={index}
                          className="flex p-1 items-center justify-between text-muted-foreground"
                        >
                          <div className="flex items-center gap-2">
                            {RenderIcon({ title: column?.title, type: column.type })}
                          </div>
                          {column.icon && <Key className="w-4 h-4 text-gray-500" />}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </SidebarContent>
        )}
      </Sidebar>
      {isMobile && <SidebarTrigger className="mt-5 ml-3" />}
    </>
  );
}
