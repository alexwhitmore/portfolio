---
date: 2024-08-11
updated: 2026-12-07
description: "Write your own Bicep functions to keep repeated logic consistent, and how they replaced my helper modules."
---

## What is Azure Bicep?

[Bicep](https://learn.microsoft.com/en-us/azure/azure-resource-manager/bicep/overview?tabs=bicep) is a domain-specific language (DSL) that uses a declarative syntax to deploy Azure resources. It provides concise syntax, reliable type safety, and support for code reuse.

You need Bicep CLI 0.26 or newer to use user-defined functions.

## What are user-defined functions?

Unlike the [standard Bicep functions](https://learn.microsoft.com/en-us/azure/azure-resource-manager/bicep/bicep-functions) that every Bicep file can use, user-defined functions are ones you write yourself. They help when a complicated expression repeats across your Bicep files and the logic has to stay consistent.

## Limitations

- The function can only use its own parameters, plus variables from the same file (Bicep 0.30 or newer) or variables you import (0.31 or newer).
- The function can't use the reference function or any of the list functions.
- Parameters for the function can't have default values.

## Your first function

```bicep main.bicep
// user-defined functions structure
func <name> (<argument> <type>, ...) <return-type> => <expression>

func myFirstFunction (message string) string => 'Your first message is ${message}'

output myFirstFunctionOutput string = myFirstFunction('Hello, World!')
```

The output:

| Function name   | Argument type | Output                               |
| :-------------- | :------------ | :----------------------------------- |
| myFirstFunction | string        | Your first message is Hello, World!  |

## Examples

Here's a practical example of a user-defined function that generates network configurations based on the deployment environment:

```bicep network-config.bicep
@export()
@description('Generates network configuration based on environment.')
func getNetworkConfig(env string) object => union({
  addressPrefix: '10.0.0.0/16'
  subnets: [
    {
      name: 'default'
      addressPrefix: '10.0.0.0/24'
    }
    {
      name: 'AzureBastionSubnet'
      addressPrefix: '10.0.1.0/27'
    }
  ]
}, env == 'Production' ? {
  ddosProtection: true
  firewallRules: [
    {
      name: 'AllowCorporate'
      startIpAddress: '203.0.113.0'
      endIpAddress: '203.0.113.255'
    }
  ]
} : {})
```

A function body is a single expression after `=>`, so there's no `var` or `return` inside it. Here `union` merges the base settings with the production extras, or with an empty object everywhere else.

Here's how you would use this function in your main Bicep file:

```bicep main.bicep
import { getNetworkConfig } from 'network-config.bicep'

param location string = resourceGroup().location
param environment string = 'Production'
param ddosProtectionPlanId string = ''

var vnetConfig = getNetworkConfig(environment)
var useDdosProtection = vnetConfig.?ddosProtection ?? false

resource virtualNetwork 'Microsoft.Network/virtualNetworks@2024-05-01' = {
  name: 'myVNet'
  location: location
  properties: {
    addressSpace: {
      addressPrefixes: [
        vnetConfig.addressPrefix
      ]
    }
    subnets: [for subnet in vnetConfig.subnets: {
      name: subnet.name
      properties: {
        addressPrefix: subnet.addressPrefix
      }
    }]
    enableDdosProtection: useDdosProtection
    ddosProtectionPlan: useDdosProtection ? { id: ddosProtectionPlanId } : null
  }
}
```

`ddosProtection` only exists in production, so `.?` reads it safely and `?? false` covers every other environment.

In production, the function returns:

```json title="Production output"
{
  "addressPrefix": "10.0.0.0/16",
  "subnets": [
    { "name": "default", "addressPrefix": "10.0.0.0/24" },
    { "name": "AzureBastionSubnet", "addressPrefix": "10.0.1.0/27" }
  ],
  "ddosProtection": true,
  "firewallRules": [
    {
      "name": "AllowCorporate",
      "startIpAddress": "203.0.113.0",
      "endIpAddress": "203.0.113.255"
    }
  ]
}
```

Outside production it returns the same object without `ddosProtection` and `firewallRules`.

This example demonstrates how user-defined functions can help manage environment-specific configurations efficiently, reducing code duplication and potential errors.

## What I did before functions

Before the introduction of user-defined functions in Bicep, I relied on what I called [[Create Helper Modules with Azure Bicep|helper modules]]. This approach involved creating a separate Bicep file as a module, outputting the result, and using it throughout my codebase. Here's a quick example:

```bicep helper.bicep
var whiteListedIps = [
  {
    Name: 'Rule1'
    CIDR: '192.0.2.0/24'
    StartIP: '192.0.2.0'
    EndIP: '192.0.2.255'
  }
]

var cosmosFormat = [for address in whiteListedIps: {
  ipAddressOrRange: address.CIDR
}]

output cosmosFormat array = cosmosFormat
```

The usage in the main file would look like this:

```bicep main.bicep
module ipRangeHelper 'helper.bicep' = {
  name: 'ip-ranges'
}

module cosmos '../cosmos.bicep' = {
  name: 'cosmosDeploy'
  params: {
    cosmosAccountName: cosmosAccountName
    ipRules: ipRangeHelper.outputs.cosmosFormat
  }
}
```

This approach served me well for years, and it still has its merits. Some benefits of using helper modules include:

- The ability to encapsulate complex logic and include resource definitions if needed.
- The flexibility to return multiple outputs of various types.

User-defined functions have several advantages over helper modules:

- No nested deployment. A module becomes its own deployment, while a function is just an expression in the same template.
- Easy parameterization and use within the same file, or in other files through `@export()` and `import`.
- Ideal for simple, repetitive logic that doesn't involve resource creation.

While both approaches have their place, the introduction of user-defined functions has significantly streamlined many of our common tasks in Bicep.

## How I use functions today

I've moved all our helper logic from helper modules to user-defined functions. This change has been particularly beneficial for handling structured IP range inputs, which are required by many of our resources but often in different formats.

```bicep ip-range-helper.bicep
var whiteListedIps = [
  {
    Name: 'Rule1'
    CIDR: '192.0.2.0/24'
    StartIP: '192.0.2.0'
    EndIP: '192.0.2.255'
  }
]

@export()
func cosmosIpFormat() array => [for address in whiteListedIps: {
  ipAddressOrRange: address.CIDR
}]

@export()
func storageIpFormat() array => [for address in whiteListedIps: {
  value: address.CIDR
  action: 'Allow'
}]
```

Here's an example of how we use these functions:

```bicep main.bicep
import { cosmosIpFormat, storageIpFormat } from 'ip-range-helper.bicep'

module storageAccountModule '../storage-account.bicep' = {
  name: 'storageDeploy'
  params: {
    storageAccountName: storageAccountName
    networkAcls: {
      defaultAction: 'Deny'
      ipRules: storageIpFormat()
    }
  }
}

module cosmos '../cosmos.bicep' = {
  name: 'cosmosDeploy'
  params: {
    cosmosAccountName: cosmosAccountName
    ipRules: cosmosIpFormat()
  }
}
```

The outputs from these functions are:

```json title="Storage account output"
[
  {
    "value": "192.0.2.0/24",
    "action": "Allow"
  }
]
```

```json title="Cosmos DB output"
[
  {
    "ipAddressOrRange": "192.0.2.0/24"
  }
]
```

The IP addresses are the same, but each resource wants them in a different shape with different parameter names. That makes it a good job for a function: one place to get the format right.

## Conclusion

User-defined functions in Bicep provide a powerful way to reduce code duplication and enforce consistent logic within your infrastructure-as-code. They offer the flexibility to create both simple and complex functions, allowing you to encapsulate logic as needed.

By using functions instead of helper modules, you can achieve the same benefits of code reuse and consistency without an extra deployment for every helper. This approach makes them more efficient and easier to maintain.
