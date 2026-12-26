// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { dateTime, decimal, many, markdown, one, oneOf, string, uri } from '../fields';
import { domainResource } from '../resource';
import { Identifier, Reference } from './datatypes';

/** A participant in the test execution, either the execution engine, a client, or a server. */
export type TestReportParticipant = R4.TestReportParticipant;
export const TestReportParticipant: FhirSchema<TestReportParticipant> = backbone("TestReportParticipant", "A participant in the test execution, either the execution engine, a client, or a server.", () => ({
  type: one(oneOf("test-engine", "client", "server"), "The type of participant."),
  uri: one(uri, "The uri of the participant."),
  display: one(string, "The display name of the participant."),
}), { required: ["type", "uri"] });

/** The operation to perform. */
export type TestReportSetupActionOperation = R4.TestReportSetupActionOperation;
export const TestReportSetupActionOperation: FhirSchema<TestReportSetupActionOperation> = backbone("TestReportSetupActionOperation", "The operation to perform.", () => ({
  result: one(oneOf("pass", "skip", "fail", "warning", "error"), "The result of this operation."),
  message: one(markdown, "A message associated with the result."),
  detail: one(uri, "A link to further details on the result."),
}), { required: ["result"] });

/** The assertion to perform. */
export type TestReportSetupActionAssert = R4.TestReportSetupActionAssert;
export const TestReportSetupActionAssert: FhirSchema<TestReportSetupActionAssert> = backbone("TestReportSetupActionAssert", "The assertion to perform.", () => ({
  result: one(oneOf("pass", "skip", "fail", "warning", "error"), "The result of this assertion."),
  message: one(markdown, "A message associated with the result."),
  detail: one(string, "A link to further details on the result."),
}), { required: ["result"] });

/** A setup operation or assert that was executed. */
export type TestReportSetupAction = R4.TestReportSetupAction;
export const TestReportSetupAction: FhirSchema<TestReportSetupAction> = backbone("TestReportSetupAction", "A setup operation or assert that was executed.", () => ({
  operation: one(TestReportSetupActionOperation, "The operation to perform."),
  assert: one(TestReportSetupActionAssert, "The assertion to perform."),
}));

/** The results of the series of required setup operations before the tests were executed. */
export type TestReportSetup = R4.TestReportSetup;
export const TestReportSetup: FhirSchema<TestReportSetup> = backbone("TestReportSetup", "The results of the series of required setup operations before the tests were executed.", () => ({
  action: many(TestReportSetupAction, "A setup operation or assert that was executed."),
}), { required: ["action"] });

/** A test operation or assert that was performed. */
export type TestReportTestAction = R4.TestReportTestAction;
export const TestReportTestAction: FhirSchema<TestReportTestAction> = backbone("TestReportTestAction", "A test operation or assert that was performed.", () => ({
  operation: one(TestReportSetupActionOperation, "The operation performed."),
  assert: one(TestReportSetupActionAssert, "The assertion performed."),
}));

/** A test executed from the test script. */
export type TestReportTest = R4.TestReportTest;
export const TestReportTest: FhirSchema<TestReportTest> = backbone("TestReportTest", "A test executed from the test script.", () => ({
  name: one(string, "Tracking/logging name of this test."),
  description: one(string, "Tracking/reporting short description of the test."),
  action: many(TestReportTestAction, "A test operation or assert that was performed."),
}), { required: ["action"] });

/** One or more teardown operations performed. */
export type TestReportTeardownAction = R4.TestReportTeardownAction;
export const TestReportTeardownAction: FhirSchema<TestReportTeardownAction> = backbone("TestReportTeardownAction", "One or more teardown operations performed.", () => ({
  operation: one(TestReportSetupActionOperation, "The teardown operation performed."),
}), { required: ["operation"] });

/** The results of running the series of required clean up steps. */
export type TestReportTeardown = R4.TestReportTeardown;
export const TestReportTeardown: FhirSchema<TestReportTeardown> = backbone("TestReportTeardown", "The results of running the series of required clean up steps.", () => ({
  action: many(TestReportTeardownAction, "One or more teardown operations performed."),
}), { required: ["action"] });

/** A summary of information based on the results of executing a TestScript. */
export type TestReport = R4.TestReport;
export const TestReport: FhirSchema<TestReport> = domainResource("TestReport", "A summary of information based on the results of executing a TestScript.", () => ({
  identifier: one(Identifier, "External identifier."),
  name: one(string, "Informal name of the executed TestScript."),
  status: one(oneOf("completed", "in-progress", "waiting", "stopped", "entered-in-error"), "The current state of this test report."),
  testScript: one(Reference, "Reference to the version-specific TestScript that was executed to produce this TestReport. Refers to: TestScript."),
  result: one(oneOf("pass", "fail", "pending"), "The overall result from the execution of the TestScript."),
  score: one(decimal, "The final score (percentage of tests passed) resulting from the execution of the TestScript."),
  tester: one(string, "Name of the tester producing this report (Organization or individual)."),
  issued: one(dateTime, "When the TestScript was executed and this TestReport was generated."),
  participant: many(TestReportParticipant, "A participant in the test execution, either the execution engine, a client, or a server."),
  setup: one(TestReportSetup, "The results of the series of required setup operations before the tests were executed."),
  test: many(TestReportTest, "A test executed from the test script."),
  teardown: one(TestReportTeardown, "The results of running the series of required clean up steps."),
}), { required: ["status", "testScript", "result"] });

