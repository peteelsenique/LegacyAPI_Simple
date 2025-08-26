'use client';

import { FC } from 'react';
import { FileCode } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { scriptTemplates, getTemplateCode } from '@/lib/script-templates';

interface ScriptTemplateSelectorProps {
  onSelectTemplate: (template: string) => void;
}

const ScriptTemplateSelector: FC<ScriptTemplateSelectorProps> = ({
  onSelectTemplate,
}) => {
  const handleTemplateChange = (templateId: string) => {
    if (templateId) {
      const code = getTemplateCode(templateId);
      if (code) {
        onSelectTemplate(code);
      }
    }
  };

  return (
    <div className="flex items-center gap-2">
      <FileCode className="h-4 w-4 text-muted-foreground" />
      <Select onValueChange={handleTemplateChange}>
        <SelectTrigger className="w-[250px]">
          <SelectValue placeholder="Select a template..." />
        </SelectTrigger>
        <SelectContent>
          {scriptTemplates.map((template) => (
            <SelectItem key={template.id} value={template.id}>
              <div>
                <div className="font-medium">{template.name}</div>
                <div className="text-xs text-muted-foreground">
                  {template.description}
                </div>
              </div>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
};

export default ScriptTemplateSelector;