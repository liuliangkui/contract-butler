/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Utility to log telemetry/tracking events to the server.
 */
export async function trackEvent(
  name: string,
  category: 'interaction' | 'navigation' | 'business_logic',
  description: string,
  page: string,
  metadata?: Record<string, any>
): Promise<void> {
  try {
    const payload = {
      name,
      category,
      description,
      page,
      metadata: metadata ? JSON.stringify(metadata) : undefined
    };

    // Log to console for debugging development
    console.debug(`[Telemetry] Tracking Event:`, payload);

    await fetch('/api/telemetry', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });
  } catch (error) {
    console.error('Failed to log telemetry event:', error);
  }
}
