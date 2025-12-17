/**
 * Network Tensor Context
 * 
 * React context for sharing network tensor state across components
 */

import { createContext } from 'react';
import type { NetworkTensorContextValue } from '../types';

export const NetworkTensorContext = createContext<NetworkTensorContextValue | null>(null);
