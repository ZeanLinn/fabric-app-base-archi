import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/components/modules/executive-dashboard.module', () => ({
  ExecutiveDashboardModule: () => <div>Executive Dashboard Mock</div>,
}));

vi.mock('@/components/modules/gold-lakehouse.module', () => ({
  GoldLakehouseModule: () => <div>Gold Lakehouse Mock</div>,
}));

vi.mock('@/components/modules/executive-notes.module', () => ({
  ExecutiveNotesModule: () => <div>Executive Notes Mock</div>,
}));

vi.mock('@/components/modules/attachments-vault.module', () => ({
  AttachmentsVaultModule: () => <div>Attachments Vault Mock</div>,
}));

import App from '@/App';

describe('App', () => {
  it('renders the Fabric App Baseline shell and lazy-switches across all 4 capability modules', async () => {
    render(<App />);
    expect(
      screen.getByRole('heading', { name: 'Fabric App Baseline' })
    ).toBeVisible();
    expect(await screen.findByText('Executive Dashboard Mock')).toBeVisible();

    fireEvent.click(screen.getByRole('tab', { name: /Gold Lakehouse/i }));
    expect(await screen.findByText('Gold Lakehouse Mock')).toBeVisible();

    fireEvent.click(screen.getByRole('tab', { name: /Executive Notes/i }));
    expect(await screen.findByText('Executive Notes Mock')).toBeVisible();

    fireEvent.click(screen.getByRole('tab', { name: /Files/i }));
    expect(await screen.findByText('Attachments Vault Mock')).toBeVisible();
  });
});
