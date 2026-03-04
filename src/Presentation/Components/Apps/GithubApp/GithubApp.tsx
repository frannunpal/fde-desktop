import type { FC } from 'react';
import type { WindowContentProps } from '@/Shared/Interfaces/IWindowContentProps';
import ExternalLinkApp from '@presentation/Components/Shared/ExternalLinkApp/ExternalLinkApp';

const GITHUB_CONFIG = {
  icon: 'BiLogoGithub',
  iconColor: '#333',
  title: 'GitHub',
  url: 'https://github.com/frannunpal',
  buttonLabel: 'Open Frannunpal Profile',
};

const GithubApp: FC<WindowContentProps> = props => (
  <ExternalLinkApp {...props} config={GITHUB_CONFIG} />
);

export default GithubApp;
