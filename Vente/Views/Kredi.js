
import { netwaye } from "../Donnees/utils/netwayeEspas.js";

export function kredi() {
netwaye();
    return `

        <div class="container-fluid">

            <div class="card">

                <div class="card-header bg-info text-white">

                    <strong>
                        KREDI
                    </strong>

                </div>


                <div class="card-body">

                    <table class="table table-bordered">

                        <thead>

                            <tr>
                                <th>ID</th>
                                <th>Kantite</th>
                                <th>Deskripsyon</th>
                                <th>Montan</th>
                                <th>Dat</th>
                            </tr>

                        </thead>

                        <tbody id="tableKredi">
                        </tbody>

                    </table>

                </div>

            </div>

        </div>

    `;
}