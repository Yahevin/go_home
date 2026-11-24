import React from 'react';
import Collapse from '@mui/material/Collapse';
import ChevronRight from '@mui/icons-material/ChevronRight';

import { Panel, Label, Header, Chevron, Content } from './styles';

type Props = {
  title: string;
  expanded: boolean;
  onToggle: () => void;
  children: React.ReactNode;
};

// сворачиваемая панель в фирменном стиле: заголовок - ярлык-фишка на границе, шеврон справа
export const CollapsiblePanel = ({ title, expanded, onToggle, children }: Props) => (
  <Panel>
    <Header onClick={onToggle}>
      <Label>{title}</Label>
      <Chevron $expanded={expanded}>
        <ChevronRight />
      </Chevron>
    </Header>
    <Collapse in={expanded} timeout="auto" unmountOnExit>
      <Content>{children}</Content>
    </Collapse>
  </Panel>
);
