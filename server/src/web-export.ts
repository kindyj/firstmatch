import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import express, { Router, type RequestHandler } from 'express';

import { contentPolicy } from './content-policy.ts';
import { ReplyError } from './reply-error.ts';

/** The page Expo Router writes for an address that no screen has. */
const NOT_FOUND = '+not-found.html';
/** Expo Router's own list of screens, for a developer. */
const SCREEN_LIST = '_sitemap.html';

/**
 * The client's web export: one page of HTML for each screen, and the files the pages load. The
 * pages are read once, here, so a server is restarted after a build.
 */
export function webExportRoutes(web_dir: string): Router {
  const names = readdirSync(web_dir, { recursive: true, encoding: 'utf8' })
    .map((name) => name.replaceAll('\\', '/'))
    .filter((name) => name.endsWith('.html') && name !== NOT_FOUND && name !== SCREEN_LIST);
  const screens = names.map((name) => ({ name, address: addressOf(name) }));
  // Express takes the first route that fits.
  screens.sort((one, other) => (rankOf(one.address) < rankOf(other.address) ? -1 : 1));
  const routes = Router();
  for (const { name, address } of screens) routes.get(address, sendPage(web_dir, name));
  const sendNotFound = sendPage(web_dir, NOT_FOUND, 404);

  // A page asked for by its file name would come without its own policy.
  const files = express.static(web_dir, { index: false });
  routes.use((request, response, next) => {
    if (request.path.endsWith('.html')) next();
    else files(request, response, next);
  });
  routes.get('/{*path}', (request, response, next) => {
    // A dot in the last part means a file. A page in its place would be taken for a script.
    if (/\.[^/]*$/.test(request.path)) {
      response.set('Cache-Control', 'no-store');
      throw new ReplyError(404, 'Not found.');
    }
    sendNotFound(request, response, next);
  });
  return routes;
}

/** `index.html` is `/`, and `jars/[jar_id].html` is `/jars/:jar_id`. A folder in brackets is left out. */
function addressOf(name: string): string {
  const parts = name
    .replace(/\.html$/, '')
    .split('/')
    .filter((part) => part !== 'index' && !/^\(.*\)$/.test(part))
    .map((part) => part.replace(/^\[\.{3}(\w+)\]$/, '*$1').replace(/^\[(\w+)\]$/, ':$1'));
  return `/${parts.join('/')}`;
}

/** Sorts a named part of an address before one that fits any word, and that before any path. */
function rankOf(address: string): string {
  return address.replaceAll('/:', '/\u{fffe}').replaceAll('/*', '/\u{ffff}');
}

function sendPage(web_dir: string, name: string, status = 200): RequestHandler {
  const page = readFileSync(join(web_dir, name), 'utf8');
  const policy = contentPolicy(page);
  return (_request, response) => {
    response
      .status(status)
      .set('Cache-Control', 'no-cache')
      .set('Content-Security-Policy', policy)
      .type('html')
      .send(page);
  };
}
