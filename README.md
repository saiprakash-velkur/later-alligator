# Later-Alligator - Browser Extension

Save links for later with a clean, minimal interface. One click to save, one click to open.

## Usage

### Saving Links

1. Right-click any link on a webpage
2. Select "Later" from context menu

![alt text](image-1.png)

3. Link is instantly saved to your timeline (newest first)

![alt text](<image.png>)
### Managing Links

1. Click the extension icon to open side panel
2. Click any link to open it (automatically moves to "You're done!")
3. Use X icon to delete links
4. Expand "You're done!" section to restore previously accessed links

### Search

Type in the search box to filter links by title

### Backup

- **Export**: Click download icon to save backup JSON file
- **Import**: Click upload icon to restore from backup

## Security

- All data stored locally using Chrome Storage API
- No external network requests
- Content Security Policy enforced
- Minimal permissions requested
- XSS protection via HTML escaping

## Browser Compatibility

- Chrome (Manifest V3)
- Brave (Manifest V3)

## License

MIT
