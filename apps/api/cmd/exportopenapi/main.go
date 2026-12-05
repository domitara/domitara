// Command exportopenapi writes the Domitara API schema to standard output.
package main

import (
	"encoding/json"
	"log"
	"os"

	"github.com/domitara/domitara/apps/api/internal/api"
)

func main() {
	if err := json.NewEncoder(os.Stdout).Encode(api.OpenAPI()); err != nil {
		log.Fatal(err)
	}
}
