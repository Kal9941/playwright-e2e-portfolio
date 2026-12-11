import type { FileChooser, Locator, Page } from '@playwright/test';
import { step } from '../../support/step';
import { ExtraPage } from './ExtraPage';

/** `/upload`: a classic file input plus a Dropzone area that opens a multi-file chooser. */
export class UploadPage extends ExtraPage {
  protected readonly path = '/upload';

  readonly heading: Locator;
  readonly uploadedFiles: Locator;
  private readonly fileInput: Locator;
  private readonly uploadButton: Locator;
  private readonly dropZone: Locator;

  constructor(page: Page) {
    super(page);
    this.heading = page.getByRole('heading', { level: 3 });
    this.uploadedFiles = page.locator('#uploaded-files');
    this.fileInput = page.locator('#file-upload');
    this.uploadButton = page.getByRole('button', { name: 'Upload' });
    this.dropZone = page.locator('#drag-drop-upload');
  }

  @step()
  async upload(filePath: string): Promise<void> {
    await this.fileInput.setInputFiles(filePath);
    await this.uploadButton.click();
  }

  /** Clicks the Dropzone area and returns the native file chooser it opens. */
  @step()
  async openDropZoneChooser(): Promise<FileChooser> {
    const chooser = this.page.waitForEvent('filechooser');
    await this.dropZone.click();
    return chooser;
  }
}
