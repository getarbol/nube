# Security

Nube authenticates callers, checks their scopes and isolates organizations for the services built
on it, so we treat vulnerabilities in it seriously.

## Report a vulnerability

Report it privately through GitHub's private vulnerability reporting: open the repository's
**Security** tab and choose **Report a vulnerability**
([direct link](https://github.com/getarbol/nube/security/advisories/new)).

If the reporting form is unavailable, ask a maintainer privately for a secure channel.
Keep vulnerability details out of public issues, pull requests and discussions.
Use synthetic data. Remove credentials, customer records and private URLs from
examples, screenshots and logs.

Include what you can:

- the affected package and version;
- what an attacker can do, and under which configuration;
- steps or a minimal application that reproduce it;
- any suggested fix.

A person answers for a report, as for [any other change](CONTRIBUTING.md#changes-made-with-ai). You may look for a
vulnerability with an AI tool. Before you send what it found, reproduce it yourself, make sure you can explain each step, and say
who it affects: a real deployment, or a case nobody has met. An AI tool is never credited as the reporter or as an author of the
fix, and we may close, without an answer, a report that no person reviewed.

We will acknowledge the report, keep you informed while we investigate, and credit you in the
advisory if you wish. We coordinate disclosure with you and publish an advisory with the fixed
version.

## Supported versions

Fixes are released on the current major version; see the [changelog](CHANGELOG.md) for which one that
is. Published releases are immutable, so a fix ships as a new version.

## In scope

Issues in the packages in this repository, for example:

- bypassing token verification, scope checks, actor-kind checks or origin pinning;
- reading or writing another organization's data through framework behavior;
- skipping input or output validation, or sending output that failed validation;
- reaching an operation or an MCP tool without the scope or actor kind it requires;
- request or response bodies, credentials or error text reaching logs or observers.

## Out of scope

- Vulnerabilities in a service's own handlers, resolvers or policies, unless Nube behaved contrary
  to its documentation.
- Misconfiguration of a deployment, such as a development token set on a deployed Worker.
- Vulnerabilities in third-party services and dependencies, which should be reported to their
  maintainers (tell us too if Nube must react).
