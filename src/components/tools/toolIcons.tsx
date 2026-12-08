import React from 'react';
import {
  AlignLeft,
  ArrowLeftRight,
  Binary,
  Braces,
  Calculator,
  Clock,
  Code2,
  FileArchive,
  FileEdit,
  FileImage,
  FileSpreadsheet,
  GitCompare,
  GraduationCap,
  ImageDown,
  KeyRound,
  Layers,
  Palette,
  Regex,
  Scissors,
  ShieldCheck,
  Timer,
  Type,
} from 'lucide-react';
import type { ToolId } from './toolTypes';

export const ToolIcon: React.FC<{ id: ToolId; className?: string }> = ({
  id,
  className = 'w-6 h-6',
}) => {
  switch (id) {
    case 'pdf-editor':
      return <FileEdit className={className} />;
    case 'pdf-merge':
      return <Layers className={className} />;
    case 'pdf-split':
      return <Scissors className={className} />;
    case 'pdf-compress':
      return <FileArchive className={className} />;
    case 'image-compress':
      return <ImageDown className={className} />;
    case 'image-to-pdf':
      return <FileImage className={className} />;
    case 'calculator':
      return <Calculator className={className} />;
    case 'unit-converter':
      return <ArrowLeftRight className={className} />;
    case 'gpa':
      return <GraduationCap className={className} />;
    case 'word-counter':
      return <AlignLeft className={className} />;
    case 'pomodoro':
      return <Timer className={className} />;
    case 'markdown':
      return <FileSpreadsheet className={className} />;
    case 'text':
      return <Type className={className} />;
    case 'json':
      return <Braces className={className} />;
    case 'regex':
      return <Regex className={className} />;
    case 'encode':
      return <Code2 className={className} />;
    case 'hash':
      return <ShieldCheck className={className} />;
    case 'jwt':
      return <KeyRound className={className} />;
    case 'diff':
      return <GitCompare className={className} />;
    case 'base':
      return <Binary className={className} />;
    case 'time':
      return <Clock className={className} />;
    case 'color':
      return <Palette className={className} />;
  }
};
