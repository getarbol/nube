// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { dateTime, decimal, many, markdown, one, oneOf, string, uri } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { Identifier, Reference } from './datatypes';
import type { BackboneElement } from './extension';

/** A participant in the test execution, either the execution engine, a client, or a server. */
export interface TestReportParticipant extends BackboneElement {
  /** The type of participant. */
  type: 'test-engine' | 'client' | 'server';
  /** The id and the extensions of type. */
  _type?: Element;
  /** The uri of the participant. */
  uri: string;
  /** The id and the extensions of uri. */
  _uri?: Element;
  /** The display name of the participant. */
  display?: string;
  /** The id and the extensions of display. */
  _display?: Element;
}
/** A participant in the test execution, either the execution engine, a client, or a server. */
export const TestReportParticipant: FhirSchema<TestReportParticipant> = backbone(
  'TestReportParticipant',
  'A participant in the test execution, either the execution engine, a client, or a server.',
  () => ({
    type: one(oneOf('test-engine', 'client', 'server'), 'The type of participant.'),
    uri: one(uri, 'The uri of the participant.'),
    display: one(string, 'The display name of the participant.'),
  }),
  { required: ['type', 'uri'] }
);

/** The operation to perform. */
export interface TestReportSetupActionOperation extends BackboneElement {
  /** The result of this operation. */
  result: 'pass' | 'skip' | 'fail' | 'warning' | 'error';
  /** The id and the extensions of result. */
  _result?: Element;
  /** A message associated with the result. */
  message?: string;
  /** The id and the extensions of message. */
  _message?: Element;
  /** A link to further details on the result. */
  detail?: string;
  /** The id and the extensions of detail. */
  _detail?: Element;
}
/** The operation to perform. */
export const TestReportSetupActionOperation: FhirSchema<TestReportSetupActionOperation> = backbone(
  'TestReportSetupActionOperation',
  'The operation to perform.',
  () => ({
    result: one(oneOf('pass', 'skip', 'fail', 'warning', 'error'), 'The result of this operation.'),
    message: one(markdown, 'A message associated with the result.'),
    detail: one(uri, 'A link to further details on the result.'),
  }),
  { required: ['result'] }
);

/** The assertion to perform. */
export interface TestReportSetupActionAssert extends BackboneElement {
  /** The result of this assertion. */
  result: 'pass' | 'skip' | 'fail' | 'warning' | 'error';
  /** The id and the extensions of result. */
  _result?: Element;
  /** A message associated with the result. */
  message?: string;
  /** The id and the extensions of message. */
  _message?: Element;
  /** A link to further details on the result. */
  detail?: string;
  /** The id and the extensions of detail. */
  _detail?: Element;
}
/** The assertion to perform. */
export const TestReportSetupActionAssert: FhirSchema<TestReportSetupActionAssert> = backbone(
  'TestReportSetupActionAssert',
  'The assertion to perform.',
  () => ({
    result: one(oneOf('pass', 'skip', 'fail', 'warning', 'error'), 'The result of this assertion.'),
    message: one(markdown, 'A message associated with the result.'),
    detail: one(string, 'A link to further details on the result.'),
  }),
  { required: ['result'] }
);

/** A setup operation or assert that was executed. */
export interface TestReportSetupAction extends BackboneElement {
  /** The operation to perform. */
  operation?: TestReportSetupActionOperation;
  /** The assertion to perform. */
  assert?: TestReportSetupActionAssert;
}
/** A setup operation or assert that was executed. */
export const TestReportSetupAction: FhirSchema<TestReportSetupAction> = backbone(
  'TestReportSetupAction',
  'A setup operation or assert that was executed.',
  () => ({
    operation: one(TestReportSetupActionOperation, 'The operation to perform.'),
    assert: one(TestReportSetupActionAssert, 'The assertion to perform.'),
  })
);

/** The results of the series of required setup operations before the tests were executed. */
export interface TestReportSetup extends BackboneElement {
  /** A setup operation or assert that was executed. */
  action: TestReportSetupAction[];
}
/** The results of the series of required setup operations before the tests were executed. */
export const TestReportSetup: FhirSchema<TestReportSetup> = backbone(
  'TestReportSetup',
  'The results of the series of required setup operations before the tests were executed.',
  () => ({
    action: many(TestReportSetupAction, 'A setup operation or assert that was executed.'),
  }),
  { required: ['action'] }
);

/** A test operation or assert that was performed. */
export interface TestReportTestAction extends BackboneElement {
  /** The operation performed. */
  operation?: TestReportSetupActionOperation;
  /** The assertion performed. */
  assert?: TestReportSetupActionAssert;
}
/** A test operation or assert that was performed. */
export const TestReportTestAction: FhirSchema<TestReportTestAction> = backbone(
  'TestReportTestAction',
  'A test operation or assert that was performed.',
  () => ({
    operation: one(TestReportSetupActionOperation, 'The operation performed.'),
    assert: one(TestReportSetupActionAssert, 'The assertion performed.'),
  })
);

/** A test executed from the test script. */
export interface TestReportTest extends BackboneElement {
  /** Tracking/logging name of this test. */
  name?: string;
  /** The id and the extensions of name. */
  _name?: Element;
  /** Tracking/reporting short description of the test. */
  description?: string;
  /** The id and the extensions of description. */
  _description?: Element;
  /** A test operation or assert that was performed. */
  action: TestReportTestAction[];
}
/** A test executed from the test script. */
export const TestReportTest: FhirSchema<TestReportTest> = backbone(
  'TestReportTest',
  'A test executed from the test script.',
  () => ({
    name: one(string, 'Tracking/logging name of this test.'),
    description: one(string, 'Tracking/reporting short description of the test.'),
    action: many(TestReportTestAction, 'A test operation or assert that was performed.'),
  }),
  { required: ['action'] }
);

/** One or more teardown operations performed. */
export interface TestReportTeardownAction extends BackboneElement {
  /** The teardown operation performed. */
  operation: TestReportSetupActionOperation;
}
/** One or more teardown operations performed. */
export const TestReportTeardownAction: FhirSchema<TestReportTeardownAction> = backbone(
  'TestReportTeardownAction',
  'One or more teardown operations performed.',
  () => ({
    operation: one(TestReportSetupActionOperation, 'The teardown operation performed.'),
  }),
  { required: ['operation'] }
);

/** The results of running the series of required clean up steps. */
export interface TestReportTeardown extends BackboneElement {
  /** One or more teardown operations performed. */
  action: TestReportTeardownAction[];
}
/** The results of running the series of required clean up steps. */
export const TestReportTeardown: FhirSchema<TestReportTeardown> = backbone(
  'TestReportTeardown',
  'The results of running the series of required clean up steps.',
  () => ({
    action: many(TestReportTeardownAction, 'One or more teardown operations performed.'),
  }),
  { required: ['action'] }
);

/** A summary of information based on the results of executing a TestScript. */
export interface TestReport extends DomainResource {
  /** Which resource it is. */
  resourceType: 'TestReport';
  /** External identifier. */
  identifier?: Identifier;
  /** Informal name of the executed TestScript. */
  name?: string;
  /** The id and the extensions of name. */
  _name?: Element;
  /** The current state of this test report. */
  status: 'completed' | 'in-progress' | 'waiting' | 'stopped' | 'entered-in-error';
  /** The id and the extensions of status. */
  _status?: Element;
  /** Reference to the version-specific TestScript that was executed to produce this TestReport. Refers to: TestScript. */
  testScript: Reference;
  /** The overall result from the execution of the TestScript. */
  result: 'pass' | 'fail' | 'pending';
  /** The id and the extensions of result. */
  _result?: Element;
  /** The final score (percentage of tests passed) resulting from the execution of the TestScript. */
  score?: number;
  /** The id and the extensions of score. */
  _score?: Element;
  /** Name of the tester producing this report (Organization or individual). */
  tester?: string;
  /** The id and the extensions of tester. */
  _tester?: Element;
  /** When the TestScript was executed and this TestReport was generated. */
  issued?: string;
  /** The id and the extensions of issued. */
  _issued?: Element;
  /** A participant in the test execution, either the execution engine, a client, or a server. */
  participant?: TestReportParticipant[];
  /** The results of the series of required setup operations before the tests were executed. */
  setup?: TestReportSetup;
  /** A test executed from the test script. */
  test?: TestReportTest[];
  /** The results of running the series of required clean up steps. */
  teardown?: TestReportTeardown;
}
/** A summary of information based on the results of executing a TestScript. */
export const TestReport: FhirSchema<TestReport> = domainResource(
  'TestReport',
  'A summary of information based on the results of executing a TestScript.',
  () => ({
    identifier: one(Identifier, 'External identifier.'),
    name: one(string, 'Informal name of the executed TestScript.'),
    status: one(
      oneOf('completed', 'in-progress', 'waiting', 'stopped', 'entered-in-error'),
      'The current state of this test report.'
    ),
    testScript: one(
      Reference,
      'Reference to the version-specific TestScript that was executed to produce this TestReport. Refers to: TestScript.'
    ),
    result: one(oneOf('pass', 'fail', 'pending'), 'The overall result from the execution of the TestScript.'),
    score: one(
      decimal,
      'The final score (percentage of tests passed) resulting from the execution of the TestScript.'
    ),
    tester: one(string, 'Name of the tester producing this report (Organization or individual).'),
    issued: one(dateTime, 'When the TestScript was executed and this TestReport was generated.'),
    participant: many(
      TestReportParticipant,
      'A participant in the test execution, either the execution engine, a client, or a server.'
    ),
    setup: one(
      TestReportSetup,
      'The results of the series of required setup operations before the tests were executed.'
    ),
    test: many(TestReportTest, 'A test executed from the test script.'),
    teardown: one(TestReportTeardown, 'The results of running the series of required clean up steps.'),
  }),
  { required: ['status', 'testScript', 'result'] }
);
