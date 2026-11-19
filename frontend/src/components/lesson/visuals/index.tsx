import React from 'react';
import type { VisualBeat } from '../../../types/lesson';
import { StepsVisual } from './StepsVisual';
import { FlowVisual } from './FlowVisual';
import { CodeVisual } from './CodeVisual';
import { TableVisual } from './TableVisual';
import { JdkJreJvmVisual } from './JdkJreJvmVisual';
import { PipelineVisual } from './PipelineVisual';
import { AnnotatedCodeVisual } from './AnnotatedCodeVisual';
import { MythFactVisual } from './MythFactVisual';
import { AssignVisual } from './AssignVisual';
import { RejectVisual } from './RejectVisual';
import { BoxesVisual } from './BoxesVisual';

export const VISUAL_REGISTRY: Record<string, React.FC<any>> = {
  steps: StepsVisual,
  flow: FlowVisual,
  code: CodeVisual,
  table: TableVisual,
  'jdk-jre-jvm': JdkJreJvmVisual,
  pipeline: PipelineVisual,
  'annotated-code': AnnotatedCodeVisual,
  'myth-fact': MythFactVisual,
  assign: AssignVisual,
  reject: RejectVisual,
  boxes: BoxesVisual,
};

interface VisualRendererProps {
  data: VisualBeat;
  pauseAllAnimations?: boolean;
  isCompletedSection?: boolean;
}

export const VisualRenderer: React.FC<VisualRendererProps> = ({
  data,
  pauseAllAnimations = false,
  isCompletedSection = false,
}) => {
  if (!data || !data.visual) return null;

  const Component = VISUAL_REGISTRY[data.visual];
  if (!Component) {
    if (typeof window !== 'undefined') {
      console.warn(`[VisualRegistry] Unknown visual name "${data.visual}". Rendering nothing.`);
    }
    return null;
  }

  // Pass all props excluding the 'visual' key
  const { visual, ...props } = data;
  return (
    <Component
      {...props}
      pauseAllAnimations={pauseAllAnimations}
      isCompletedSection={isCompletedSection}
    />
  );
};

export {
  StepsVisual,
  FlowVisual,
  CodeVisual,
  TableVisual,
  JdkJreJvmVisual,
  PipelineVisual,
  AnnotatedCodeVisual,
  MythFactVisual,
  AssignVisual,
  RejectVisual,
  BoxesVisual,
};
