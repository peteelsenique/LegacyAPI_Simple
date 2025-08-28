'use client';

import { FC, useState, useMemo } from 'react';
import { Search, FileCode, FileDown, FormInput, Navigation, Database, Shield } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { templateManager, Template } from '@/templates/playwright';

interface TemplateSelectorProps {
  onSelect: (template: Template) => void;
  onCancel?: () => void;
}

const categoryIcons = {
  'file-download': FileDown,
  'form': FormInput,
  'navigation': Navigation,
  'data-extraction': Database,
  'authentication': Shield,
};

const categoryLabels = {
  'file-download': 'File Download',
  'form': 'Forms',
  'navigation': 'Navigation',
  'data-extraction': 'Data Extraction',
  'authentication': 'Authentication',
};

export const TemplateSelector: FC<TemplateSelectorProps> = ({ onSelect, onCancel }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const templates = useMemo(() => {
    let filtered = templateManager.listTemplates(
      selectedCategory !== 'all' ? selectedCategory : undefined
    );

    if (searchQuery) {
      filtered = templateManager.searchTemplates(searchQuery);
      if (selectedCategory !== 'all') {
        filtered = filtered.filter(t => t.category === selectedCategory);
      }
    }

    return filtered;
  }, [searchQuery, selectedCategory]);

  const categories = useMemo(() => {
    return ['all', ...templateManager.getCategories()];
  }, []);

  return (
    <div className="space-y-4">
      <div className="flex items-center space-x-2">
        <div className="relative flex-1">
          <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search templates..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-8"
          />
        </div>
        {onCancel && (
          <Button variant="outline" onClick={onCancel}>
            Cancel
          </Button>
        )}
      </div>

      <Tabs value={selectedCategory} onValueChange={setSelectedCategory} className="w-full">
        <TabsList className="w-full flex flex-wrap justify-start h-auto p-1">
          {categories.map((category) => {
            const Icon = category === 'all' ? FileCode : categoryIcons[category as keyof typeof categoryIcons];
            const label = category === 'all' ? 'All Templates' : categoryLabels[category as keyof typeof categoryLabels];
            
            return (
              <TabsTrigger key={category} value={category} className="flex items-center gap-1 px-3 py-1.5 text-sm">
                {Icon && <Icon className="h-3.5 w-3.5" />}
                <span>{label}</span>
              </TabsTrigger>
            );
          })}
        </TabsList>

        <TabsContent value={selectedCategory} className="mt-4">
          <ScrollArea className="h-[450px] pr-4">
            <div className="grid gap-4 md:grid-cols-2">
              {templates.map((template) => {
                const Icon = categoryIcons[template.category];
                
                return (
                  <Card
                    key={template.id}
                    className="cursor-pointer transition-colors hover:bg-accent"
                    onClick={() => onSelect(template)}
                  >
                    <CardHeader>
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-2">
                          {Icon && <Icon className="h-5 w-5 text-muted-foreground" />}
                          <CardTitle className="text-base">{template.name}</CardTitle>
                        </div>
                        <Badge variant="secondary" className="text-xs">
                          {template.returnType}
                        </Badge>
                      </div>
                      <CardDescription className="text-sm">
                        {template.description}
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="flex flex-wrap gap-1">
                        <Badge variant="outline" className="text-xs">
                          {template.parameters.filter(p => p.required).length} required params
                        </Badge>
                        <Badge variant="outline" className="text-xs">
                          {template.examples.length} examples
                        </Badge>
                        {template.timeout && (
                          <Badge variant="outline" className="text-xs">
                            {template.timeout / 1000}s timeout
                          </Badge>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>

            {templates.length === 0 && (
              <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
                <FileCode className="h-12 w-12 mb-2" />
                <p>No templates found</p>
                {searchQuery && (
                  <p className="text-sm">Try adjusting your search</p>
                )}
              </div>
            )}
          </ScrollArea>
        </TabsContent>
      </Tabs>
    </div>
  );
};