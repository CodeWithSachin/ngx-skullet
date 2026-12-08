import "@angular/compiler";
import { TestBed } from "@angular/core/testing";
import {
  BrowserDynamicTestingModule,
  platformBrowserDynamicTesting,
} from "@angular/platform-browser-dynamic/testing";

// The dynamic platform supplies the runtime compiler: test hosts are JIT
// compiled, and the library's partial-compiled output is linked at runtime.
TestBed.initTestEnvironment(BrowserDynamicTestingModule, platformBrowserDynamicTesting());
