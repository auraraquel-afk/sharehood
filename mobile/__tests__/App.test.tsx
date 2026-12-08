/**
 * @format
 */

import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import App from '../App';

jest.mock('../services/sesion', () => ({
  cerrarSesion: jest.fn(),
  guardarSesion: jest.fn(),
  obtenerSesion: jest.fn(() => new Promise(() => {})),
}));

test('renders the initial loading screen', () => {
  let app: ReactTestRenderer.ReactTestRenderer;
  ReactTestRenderer.act(() => {
    app = ReactTestRenderer.create(<App />);
  });
  expect(app!.toJSON()).toBeTruthy();
});
