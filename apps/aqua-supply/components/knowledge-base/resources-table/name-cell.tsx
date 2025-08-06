import {
  KnowledgeBaseFile,
  useGetKnowledgeBaseManifest,
} from '@/hooks/data-fetching/useKnowledgebase';
import { useTheme } from 'next-themes';
import Image from 'next/image';
import Link from 'next/link';

interface NameCellProps {
  row: {
    original: KnowledgeBaseFile;
    getValue: (key: string) => string;
  };
}

const NameCell = ({ row }: NameCellProps) => {
  const { data: knowledgebaseManifestData } = useGetKnowledgeBaseManifest();
  const manifest = knowledgebaseManifestData?.data.resource_types;
  const typeInfo = manifest?.find(m => m.key === row.original.resource_types);

  const { theme } = useTheme();

  return (
    <div className="flex items-center gap-3">
      {typeInfo && (
        <Image
          src={theme === 'dark' ? typeInfo.dark_icon_url : typeInfo.light_icon_url}
          alt={typeInfo.key}
          width={16}
          height={16}
        />
      )}
      <Link href={`/dashboard/resources/${row.original.id}`}>
        <span className="font-medium hover:underline hover:text-primary text-gray-900">
          {row.getValue('name')}
        </span>
      </Link>
    </div>
  );
};

export default NameCell;
